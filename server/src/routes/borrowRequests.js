import { body, param } from 'express-validator';
import express from 'express';

import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();
const statuses = ['Pending', 'Approved', 'Rejected', 'Returned', 'Overdue'];

const requestSelect = `
  SELECT
    br.*,
    CASE
      WHEN br.status = 'Approved' AND br.expected_return_date < CURDATE() THEN 'Overdue'
      ELSE br.status
    END AS display_status,
    assets.asset_name,
    assets.asset_tag,
    assets.status AS asset_status,
    users.name AS requested_by_name,
    users.email AS requested_by_email,
    reviewer.name AS reviewed_by_name
  FROM borrow_requests br
  LEFT JOIN assets ON br.asset_id = assets.id
  LEFT JOIN users ON br.user_id = users.id
  LEFT JOIN users reviewer ON br.reviewed_by = reviewer.id
`;

router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filters = [];
    const values = [];

    if (!['Admin', 'Inventory Manager'].includes(req.user.role)) {
      filters.push('br.user_id = ?');
      values.push(req.user.id);
    }

    if (req.query.status) {
      if (req.query.status === 'Overdue') {
        filters.push("br.status = 'Approved' AND br.expected_return_date < CURDATE()");
      } else {
        filters.push('br.status = ?');
        values.push(req.query.status);
      }
    }

    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const rows = await query(`${requestSelect} ${where} ORDER BY br.created_at DESC`, values);

    return res.json(rows);
  }),
);

router.get(
  '/mine',
  asyncHandler(async (req, res) => {
    const rows = await query(`${requestSelect} WHERE br.user_id = ? ORDER BY br.created_at DESC`, [req.user.id]);
    return res.json(rows);
  }),
);

router.post(
  '/',
  [
    body('asset_id').isInt().withMessage('Choose an asset.'),
    body('purpose').trim().isLength({ min: 5 }).withMessage('Purpose must be at least 5 characters.'),
    body('borrow_date').isISO8601().withMessage('Borrow date is required.'),
    body('expected_return_date').isISO8601().withMessage('Expected return date is required.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { asset_id, purpose, borrow_date, expected_return_date } = req.body;
    const assets = await query('SELECT * FROM assets WHERE id = ?', [asset_id]);
    const asset = assets[0];

    if (!asset) {
      return res.status(404).json({ message: 'Asset not found.' });
    }

    if (asset.status !== 'Available' || asset.quantity < 1) {
      return res.status(400).json({ message: 'This asset is not currently available to borrow.' });
    }

    const result = await query(
      `INSERT INTO borrow_requests
        (asset_id, user_id, purpose, borrow_date, expected_return_date, status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      [asset_id, req.user.id, purpose, borrow_date, expected_return_date],
    );

    await createAuditLog({
      req,
      action: 'REQUEST_BORROW',
      entityType: 'borrow_requests',
      entityId: result.insertId,
      details: { asset_id, purpose, borrow_date, expected_return_date },
    });

    const [created] = await query(`${requestSelect} WHERE br.id = ?`, [result.insertId]);
    return res.status(201).json(created);
  }),
);

router.patch(
  '/:id/approve',
  authorize('Admin', 'Inventory Manager'),
  [param('id').isInt().withMessage('Invalid request ID.')],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const rows = await query('SELECT * FROM borrow_requests WHERE id = ?', [id]);
    const request = rows[0];

    if (!request) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending requests can be approved.' });
    }

    const assets = await query('SELECT * FROM assets WHERE id = ?', [request.asset_id]);
    const asset = assets[0];

    if (!asset || asset.status !== 'Available' || asset.quantity < 1) {
      return res.status(400).json({ message: 'The requested asset is no longer available.' });
    }

    await query(
      `UPDATE borrow_requests
       SET status = 'Approved', reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [req.user.id, id],
    );
    await query("UPDATE assets SET status = 'Borrowed' WHERE id = ?", [request.asset_id]);

    await createAuditLog({
      req,
      action: 'APPROVE_BORROW',
      entityType: 'borrow_requests',
      entityId: id,
      details: { asset_id: request.asset_id },
    });

    const [updated] = await query(`${requestSelect} WHERE br.id = ?`, [id]);
    return res.json(updated);
  }),
);

router.patch(
  '/:id/reject',
  authorize('Admin', 'Inventory Manager'),
  [
    param('id').isInt().withMessage('Invalid request ID.'),
    body('reason').optional({ checkFalsy: true }).trim(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const rows = await query('SELECT * FROM borrow_requests WHERE id = ?', [id]);
    const request = rows[0];

    if (!request) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending requests can be rejected.' });
    }

    await query(
      `UPDATE borrow_requests
       SET status = 'Rejected', reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [req.user.id, id],
    );

    await createAuditLog({
      req,
      action: 'REJECT_BORROW',
      entityType: 'borrow_requests',
      entityId: id,
      details: { reason: req.body.reason || '' },
    });

    const [updated] = await query(`${requestSelect} WHERE br.id = ?`, [id]);
    return res.json(updated);
  }),
);

router.patch(
  '/:id/return',
  [param('id').isInt().withMessage('Invalid request ID.')],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const rows = await query('SELECT * FROM borrow_requests WHERE id = ?', [id]);
    const request = rows[0];

    if (!request) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }

    const canReturnOwn = Number(request.user_id) === Number(req.user.id);
    const canManageReturn = ['Admin', 'Inventory Manager'].includes(req.user.role);

    if (!canReturnOwn && !canManageReturn) {
      return res.status(403).json({ message: 'You can only return your own borrowed assets.' });
    }

    if (!['Approved', 'Overdue'].includes(request.status)) {
      const isComputedOverdue = request.status === 'Approved' && request.expected_return_date < new Date().toISOString().slice(0, 10);

      if (!isComputedOverdue) {
        return res.status(400).json({ message: 'Only approved or overdue assets can be returned.' });
      }
    }

    await query(
      `UPDATE borrow_requests
       SET status = 'Returned', actual_return_date = CURDATE(), reviewed_by = COALESCE(reviewed_by, ?)
       WHERE id = ?`,
      [req.user.id, id],
    );
    await query("UPDATE assets SET status = 'Available' WHERE id = ?", [request.asset_id]);

    await createAuditLog({
      req,
      action: 'RETURN_ASSET',
      entityType: 'borrow_requests',
      entityId: id,
      details: { asset_id: request.asset_id },
    });

    const [updated] = await query(`${requestSelect} WHERE br.id = ?`, [id]);
    return res.json(updated);
  }),
);

router.patch(
  '/:id/status',
  authorize('Admin', 'Inventory Manager'),
  [
    param('id').isInt().withMessage('Invalid request ID.'),
    body('status').isIn(statuses).withMessage('Choose a valid status.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const rows = await query('SELECT * FROM borrow_requests WHERE id = ?', [id]);

    if (!rows.length) {
      return res.status(404).json({ message: 'Borrow request not found.' });
    }

    await query('UPDATE borrow_requests SET status = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?', [
      status,
      req.user.id,
      id,
    ]);

    await createAuditLog({
      req,
      action: 'UPDATE_BORROW_STATUS',
      entityType: 'borrow_requests',
      entityId: id,
      details: { status },
    });

    const [updated] = await query(`${requestSelect} WHERE br.id = ?`, [id]);
    return res.json(updated);
  }),
);

export default router;
