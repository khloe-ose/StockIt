import express from 'express';

import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.use(authenticate, authorize('Admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filters = [];
    const values = [];

    if (req.query.action) {
      filters.push('audit_logs.action = ?');
      values.push(req.query.action);
    }

    if (req.query.entity_type) {
      filters.push('audit_logs.entity_type = ?');
      values.push(req.query.entity_type);
    }

    if (req.query.q) {
      filters.push('(audit_logs.action LIKE ? OR audit_logs.entity_type LIKE ? OR users.name LIKE ?)');
      values.push(`%${req.query.q}%`, `%${req.query.q}%`, `%${req.query.q}%`);
    }

    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const rows = await query(
      `SELECT audit_logs.*, users.name AS user_name, users.email AS user_email
       FROM audit_logs
       LEFT JOIN users ON audit_logs.user_id = users.id
       ${where}
       ORDER BY audit_logs.created_at DESC
       LIMIT 300`,
      values,
    );

    res.json(rows);
  }),
);

export default router;
