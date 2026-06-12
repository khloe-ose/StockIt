import { pool } from '../config/db.js';

export const createAuditLog = async ({ req, action, entityType, entityId = null, details = null }) => {
  try {
    await pool.execute(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user?.id || null,
        action,
        entityType,
        entityId,
        details ? JSON.stringify(details) : null,
        req.ip,
      ],
    );
  } catch (error) {
    console.error('Audit log write failed:', error.message);
  }
};
