import { body, param } from 'express-validator';
import express from 'express';

import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = `%${req.query.q || ''}%`;
    const rows = await query(
      `SELECT locations.*, COUNT(assets.id) AS asset_count
       FROM locations
       LEFT JOIN assets ON assets.location_id = locations.id
       WHERE locations.name LIKE ? OR locations.building LIKE ? OR locations.room LIKE ?
       GROUP BY locations.id
       ORDER BY locations.name ASC`,
      [search, search, search],
    );

    res.json(rows);
  }),
);

router.post(
  '/',
  authorize('Admin', 'Inventory Manager'),
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Location name must be at least 2 characters.'),
    body('building').optional({ checkFalsy: true }).trim(),
    body('room').optional({ checkFalsy: true }).trim(),
    body('description').optional({ checkFalsy: true }).trim(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, building = '', room = '', description = '' } = req.body;
    const result = await query(
      'INSERT INTO locations (name, building, room, description) VALUES (?, ?, ?, ?)',
      [name, building, room, description],
    );
    const [location] = await query('SELECT * FROM locations WHERE id = ?', [result.insertId]);

    await createAuditLog({
      req,
      action: 'CREATE_LOCATION',
      entityType: 'locations',
      entityId: location.id,
      details: { name, building, room },
    });

    return res.status(201).json(location);
  }),
);

router.put(
  '/:id',
  authorize('Admin', 'Inventory Manager'),
  [
    param('id').isInt().withMessage('Invalid location ID.'),
    body('name').trim().isLength({ min: 2 }).withMessage('Location name must be at least 2 characters.'),
    body('building').optional({ checkFalsy: true }).trim(),
    body('room').optional({ checkFalsy: true }).trim(),
    body('description').optional({ checkFalsy: true }).trim(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, building = '', room = '', description = '' } = req.body;
    const existing = await query('SELECT * FROM locations WHERE id = ?', [id]);

    if (!existing.length) {
      return res.status(404).json({ message: 'Location not found.' });
    }

    await query(
      'UPDATE locations SET name = ?, building = ?, room = ?, description = ? WHERE id = ?',
      [name, building, room, description, id],
    );
    const [location] = await query('SELECT * FROM locations WHERE id = ?', [id]);

    await createAuditLog({
      req,
      action: 'UPDATE_LOCATION',
      entityType: 'locations',
      entityId: id,
      details: { before: existing[0], after: { name, building, room, description } },
    });

    return res.json(location);
  }),
);

router.delete(
  '/:id',
  authorize('Admin', 'Inventory Manager'),
  [param('id').isInt().withMessage('Invalid location ID.')],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const assets = await query('SELECT id FROM assets WHERE location_id = ? LIMIT 1', [id]);

    if (assets.length) {
      return res.status(400).json({ message: 'Move or delete assets in this location first.' });
    }

    const rows = await query('SELECT * FROM locations WHERE id = ?', [id]);

    if (!rows.length) {
      return res.status(404).json({ message: 'Location not found.' });
    }

    await query('DELETE FROM locations WHERE id = ?', [id]);
    await createAuditLog({
      req,
      action: 'DELETE_LOCATION',
      entityType: 'locations',
      entityId: id,
      details: rows[0],
    });

    return res.json({ message: 'Location deleted.' });
  }),
);

export default router;
