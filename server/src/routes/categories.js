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
      `SELECT categories.*, COUNT(assets.id) AS asset_count
       FROM categories
       LEFT JOIN assets ON assets.category_id = categories.id
       WHERE categories.name LIKE ? OR categories.description LIKE ?
       GROUP BY categories.id
       ORDER BY categories.name ASC`,
      [search, search],
    );

    res.json(rows);
  }),
);

router.post(
  '/',
  authorize('Admin', 'Inventory Manager'),
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Category name must be at least 2 characters.'),
    body('description').optional({ checkFalsy: true }).trim(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, description = '' } = req.body;
    const duplicate = await query('SELECT id FROM categories WHERE name = ?', [name]);

    if (duplicate.length) {
      return res.status(409).json({ message: 'Category already exists.' });
    }

    const result = await query('INSERT INTO categories (name, description) VALUES (?, ?)', [name, description]);
    const [category] = await query('SELECT * FROM categories WHERE id = ?', [result.insertId]);

    await createAuditLog({
      req,
      action: 'CREATE_CATEGORY',
      entityType: 'categories',
      entityId: category.id,
      details: { name },
    });

    return res.status(201).json(category);
  }),
);

router.put(
  '/:id',
  authorize('Admin', 'Inventory Manager'),
  [
    param('id').isInt().withMessage('Invalid category ID.'),
    body('name').trim().isLength({ min: 2 }).withMessage('Category name must be at least 2 characters.'),
    body('description').optional({ checkFalsy: true }).trim(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, description = '' } = req.body;
    const existing = await query('SELECT * FROM categories WHERE id = ?', [id]);

    if (!existing.length) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    const duplicate = await query('SELECT id FROM categories WHERE name = ? AND id <> ?', [name, id]);

    if (duplicate.length) {
      return res.status(409).json({ message: 'Category already exists.' });
    }

    await query('UPDATE categories SET name = ?, description = ? WHERE id = ?', [name, description, id]);
    const [category] = await query('SELECT * FROM categories WHERE id = ?', [id]);

    await createAuditLog({
      req,
      action: 'UPDATE_CATEGORY',
      entityType: 'categories',
      entityId: id,
      details: { before: existing[0], after: { name, description } },
    });

    return res.json(category);
  }),
);

router.delete(
  '/:id',
  authorize('Admin', 'Inventory Manager'),
  [param('id').isInt().withMessage('Invalid category ID.')],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const assets = await query('SELECT id FROM assets WHERE category_id = ? LIMIT 1', [id]);

    if (assets.length) {
      return res.status(400).json({ message: 'Move or delete assets in this category first.' });
    }

    const rows = await query('SELECT * FROM categories WHERE id = ?', [id]);

    if (!rows.length) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    await query('DELETE FROM categories WHERE id = ?', [id]);
    await createAuditLog({
      req,
      action: 'DELETE_CATEGORY',
      entityType: 'categories',
      entityId: id,
      details: rows[0],
    });

    return res.json({ message: 'Category deleted.' });
  }),
);

export default router;
