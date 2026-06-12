import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import express from 'express';
import jwt from 'jsonwebtoken';

import { query } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();

const publicUserFields = 'id, name, email, role, status, created_at';

const issueToken = (user) => {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'stockit_dev_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
  );
};

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters.'),
    body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);

    if (existing.length) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password, role, status)
       VALUES (?, ?, ?, 'Staff', 'Active')`,
      [name, email, passwordHash],
    );

    const [user] = await query(`SELECT ${publicUserFields} FROM users WHERE id = ?`, [result.insertId]);
    const token = issueToken(user);

    req.user = user;
    await createAuditLog({
      req,
      action: 'REGISTER',
      entityType: 'users',
      entityId: user.id,
      details: { email: user.email, role: user.role },
    });

    return res.status(201).json({ user, token });
  }),
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const users = await query('SELECT * FROM users WHERE email = ?', [email]);
    const user = users[0];

    if (!user || user.status !== 'Active') {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      created_at: user.created_at,
    };

    const token = issueToken(safeUser);

    req.user = safeUser;
    await createAuditLog({
      req,
      action: 'LOGIN',
      entityType: 'users',
      entityId: user.id,
      details: { email: user.email },
    });

    return res.json({ user: safeUser, token });
  }),
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const users = await query(`SELECT ${publicUserFields} FROM users WHERE id = ?`, [req.user.id]);

    if (!users.length || users[0].status !== 'Active') {
      return res.status(401).json({ message: 'User account is inactive or no longer exists.' });
    }

    return res.json({ user: users[0] });
  }),
);

export default router;
