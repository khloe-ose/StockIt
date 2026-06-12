import express from 'express';

import { query } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.use(authenticate, authorize('Admin'));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [inventoryByLocation, borrowStatusBreakdown, overdueRequests, lowStockAssets, recentAuditLogs] = await Promise.all([
      query(
        `SELECT
          COALESCE(locations.name, 'Unassigned') AS location,
          COUNT(assets.id) AS total_assets,
          SUM(assets.status = 'Available') AS available_assets,
          SUM(assets.status = 'Borrowed') AS borrowed_assets,
          SUM(assets.quantity) AS total_quantity
         FROM assets
         LEFT JOIN locations ON assets.location_id = locations.id
         GROUP BY locations.name
         ORDER BY total_assets DESC`,
      ),
      query(
        `SELECT
          CASE
            WHEN status = 'Approved' AND expected_return_date < CURDATE() THEN 'Overdue'
            ELSE status
          END AS status,
          COUNT(*) AS count
         FROM borrow_requests
         GROUP BY
          CASE
            WHEN status = 'Approved' AND expected_return_date < CURDATE() THEN 'Overdue'
            ELSE status
          END`,
      ),
      query(
        `SELECT br.*, assets.asset_name, assets.asset_tag, users.name AS requested_by_name
         FROM borrow_requests br
         LEFT JOIN assets ON br.asset_id = assets.id
         LEFT JOIN users ON br.user_id = users.id
         WHERE br.status = 'Approved' AND br.expected_return_date < CURDATE()
         ORDER BY br.expected_return_date ASC`,
      ),
      query(
        `SELECT assets.*, categories.name AS category_name, locations.name AS location_name
         FROM assets
         LEFT JOIN categories ON assets.category_id = categories.id
         LEFT JOIN locations ON assets.location_id = locations.id
         WHERE assets.quantity <= 2
         ORDER BY assets.quantity ASC, assets.asset_name ASC`,
      ),
      query(
        `SELECT audit_logs.*, users.name AS user_name
         FROM audit_logs
         LEFT JOIN users ON audit_logs.user_id = users.id
         ORDER BY audit_logs.created_at DESC
         LIMIT 20`,
      ),
    ]);

    res.json({
      generatedAt: new Date().toISOString(),
      inventoryByLocation,
      borrowStatusBreakdown,
      overdueRequests,
      lowStockAssets,
      recentAuditLogs,
    });
  }),
);

export default router;
