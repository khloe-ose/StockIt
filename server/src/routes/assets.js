import { body, param } from 'express-validator';
import express from 'express';

import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createAuditLog } from '../utils/audit.js';
import { generateAssetQr } from '../utils/qr.js';

const router = express.Router();
const assetStatuses = ['Available', 'Borrowed', 'Under Maintenance', 'Retired'];
const assetConditions = ['New', 'Good', 'Fair', 'Damaged'];

const assetSelect = `
  SELECT
    assets.*,
    categories.name AS category_name,
    locations.name AS location_name,
    locations.building AS location_building,
    locations.room AS location_room
  FROM assets
  LEFT JOIN categories ON assets.category_id = categories.id
  LEFT JOIN locations ON assets.location_id = locations.id
`;

const assetValidators = [
  body('asset_name').trim().isLength({ min: 2 }).withMessage('Asset name must be at least 2 characters.'),
  body('asset_tag').trim().isLength({ min: 2 }).withMessage('Asset tag is required.'),
  body('category_id').isInt().withMessage('Choose a category.'),
  body('location_id').isInt().withMessage('Choose a location.'),
  body('description').optional({ checkFalsy: true }).trim(),
  body('quantity').isInt({ min: 0 }).withMessage('Quantity must be 0 or greater.'),
  body('status').isIn(assetStatuses).withMessage('Choose a valid status.'),
  body('asset_condition').isIn(assetConditions).withMessage('Choose a valid condition.'),
];

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filters = [];
    const values = [];

    if (req.query.q) {
      filters.push('(assets.asset_name LIKE ? OR assets.asset_tag LIKE ? OR assets.description LIKE ?)');
      values.push(`%${req.query.q}%`, `%${req.query.q}%`, `%${req.query.q}%`);
    }

    for (const key of ['category_id', 'location_id', 'status', 'asset_condition']) {
      if (req.query[key]) {
        filters.push(`assets.${key} = ?`);
        values.push(req.query[key]);
      }
    }

    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const rows = await query(`${assetSelect} ${where} ORDER BY assets.created_at DESC`, values);

    res.json(rows);
  }),
);

router.get(
  '/:id',
  [param('id').isInt().withMessage('Invalid asset ID.')],
  validate,
  asyncHandler(async (req, res) => {
    const rows = await query(`${assetSelect} WHERE assets.id = ?`, [req.params.id]);

    if (!rows.length) {
      return res.status(404).json({ message: 'Asset not found.' });
    }

    const activeRequests = await query(
      `SELECT br.*, users.name AS requested_by_name
       FROM borrow_requests br
       LEFT JOIN users ON br.user_id = users.id
       WHERE br.asset_id = ? AND br.status IN ('Pending', 'Approved', 'Overdue')
       ORDER BY br.created_at DESC`,
      [req.params.id],
    );

    return res.json({ ...rows[0], active_requests: activeRequests });
  }),
);

router.post(
  '/',
  authorize('Admin', 'Inventory Manager'),
  assetValidators,
  validate,
  asyncHandler(async (req, res) => {
    const {
      asset_name,
      asset_tag,
      category_id,
      location_id,
      description = '',
      quantity,
      status,
      asset_condition,
    } = req.body;

    const duplicate = await query('SELECT id FROM assets WHERE asset_tag = ?', [asset_tag]);

    if (duplicate.length) {
      return res.status(409).json({ message: 'Asset tag already exists.' });
    }

    const result = await query(
      `INSERT INTO assets
        (asset_name, asset_tag, category_id, location_id, description, quantity, status, asset_condition)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [asset_name, asset_tag, category_id, location_id, description, quantity, status, asset_condition],
    );

    const [createdAsset] = await query('SELECT * FROM assets WHERE id = ?', [result.insertId]);
    const qrCode = await generateAssetQr(createdAsset);
    await query('UPDATE assets SET qr_code = ? WHERE id = ?', [qrCode, createdAsset.id]);

    await createAuditLog({
      req,
      action: 'CREATE_ASSET',
      entityType: 'assets',
      entityId: createdAsset.id,
      details: { asset_name, asset_tag, status, asset_condition },
    });

    const [asset] = await query(`${assetSelect} WHERE assets.id = ?`, [createdAsset.id]);
    return res.status(201).json(asset);
  }),
);

router.put(
  '/:id',
  authorize('Admin', 'Inventory Manager'),
  [param('id').isInt().withMessage('Invalid asset ID.'), ...assetValidators],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const existing = await query('SELECT * FROM assets WHERE id = ?', [id]);

    if (!existing.length) {
      return res.status(404).json({ message: 'Asset not found.' });
    }

    const {
      asset_name,
      asset_tag,
      category_id,
      location_id,
      description = '',
      quantity,
      status,
      asset_condition,
    } = req.body;

    const duplicate = await query('SELECT id FROM assets WHERE asset_tag = ? AND id <> ?', [asset_tag, id]);

    if (duplicate.length) {
      return res.status(409).json({ message: 'Asset tag already exists.' });
    }

    await query(
      `UPDATE assets
       SET asset_name = ?, asset_tag = ?, category_id = ?, location_id = ?, description = ?,
           quantity = ?, status = ?, asset_condition = ?
       WHERE id = ?`,
      [asset_name, asset_tag, category_id, location_id, description, quantity, status, asset_condition, id],
    );

    const [updatedAsset] = await query('SELECT * FROM assets WHERE id = ?', [id]);
    const qrCode = await generateAssetQr(updatedAsset);
    await query('UPDATE assets SET qr_code = ? WHERE id = ?', [qrCode, id]);

    await createAuditLog({
      req,
      action: 'UPDATE_ASSET',
      entityType: 'assets',
      entityId: id,
      details: { before: existing[0], after: req.body },
    });

    const [asset] = await query(`${assetSelect} WHERE assets.id = ?`, [id]);
    return res.json(asset);
  }),
);

router.delete(
  '/:id',
  authorize('Admin', 'Inventory Manager'),
  [param('id').isInt().withMessage('Invalid asset ID.')],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const rows = await query('SELECT asset_name, asset_tag FROM assets WHERE id = ?', [id]);

    if (!rows.length) {
      return res.status(404).json({ message: 'Asset not found.' });
    }

    await query('DELETE FROM assets WHERE id = ?', [id]);
    await createAuditLog({
      req,
      action: 'DELETE_ASSET',
      entityType: 'assets',
      entityId: id,
      details: rows[0],
    });

    return res.json({ message: 'Asset deleted.' });
  }),
);

export default router;
