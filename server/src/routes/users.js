import bcrypt from 'bcryptjs';
import { body, param } from 'express-validator';
import express from 'express';

import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();
const roles = ['Admin', 'Inventory Manager', 'Staff'];
const statuses = ['Active', 'Inactive'];
const publicUserFields = 'id, name, email, role, status, created_at, updated_at';

router.use(authenticate, authorize('Admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = `%${req.query.q || ''}%`;
    const users = await query(
      `SELECT ${publicUserFields}
       FROM users
       WHERE name LIKE ? OR email LIKE ? OR role LIKE ?
       ORDER BY created_at DESC`,
      [search, search, search],
    );

    res.json(users);
  }),
);

router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters.'),
    body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('role').isIn(roles).withMessage('Choose a valid role.'),
    body('status').optional().isIn(statuses).withMessage('Choose a valid status.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, password, role, status = 'Active' } = req.body;
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);

    if (existing.length) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password, role, status)
       VALUES (?, ?, ?, ?, ?)`,
      [name, email, passwordHash, role, status],
    );
    const [user] = await query(`SELECT ${publicUserFields} FROM users WHERE id = ?`, [result.insertId]);

    await createAuditLog({
      req,
      action: 'CREATE_USER',
      entityType: 'users',
      entityId: user.id,
      details: { email, role, status },
    });

    return res.status(201).json(user);
  }),
);

router.put(
  '/:id',
  [
    param('id').isInt().withMessage('Invalid user ID.'),
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters.'),
    body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
    body('role').isIn(roles).withMessage('Choose a valid role.'),
    body('status').isIn(statuses).withMessage('Choose a valid status.'),
    body('password').optional({ checkFalsy: true }).isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, email, role, status, password } = req.body;
    const users = await query('SELECT id FROM users WHERE id = ?', [id]);

    if (!users.length) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const duplicate = await query('SELECT id FROM users WHERE email = ? AND id <> ?', [email, id]);

    if (duplicate.length) {
      return res.status(409).json({ message: 'Another user already uses this email.' });
    }

    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      await query(
        `UPDATE users SET name = ?, email = ?, role = ?, status = ?, password = ?
         WHERE id = ?`,
        [name, email, role, status, passwordHash, id],
      );
    } else {
      await query(
        `UPDATE users SET name = ?, email = ?, role = ?, status = ?
         WHERE id = ?`,
        [name, email, role, status, id],
      );
    }

    const [user] = await query(`SELECT ${publicUserFields} FROM users WHERE id = ?`, [id]);

    await createAuditLog({
      req,
      action: 'UPDATE_USER',
      entityType: 'users',
      entityId: id,
      details: { email, role, status, passwordChanged: Boolean(password) },
    });

    return res.json(user);
  }),
);

router.delete(
  '/:id',
  [param('id').isInt().withMessage('Invalid user ID.')],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (Number(id) === Number(req.user.id)) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }

    const users = await query('SELECT email, role FROM users WHERE id = ?', [id]);

    if (!users.length) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await query('DELETE FROM users WHERE id = ?', [id]);
    await createAuditLog({
      req,
      action: 'DELETE_USER',
      entityType: 'users',
      entityId: id,
      details: users[0],
    });

    return res.json({ message: 'User deleted.' });
  }),
);

export default router;
