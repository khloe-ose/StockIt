import express from 'express';

import { query } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.use(authenticate);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const [[assetCounts], [overdueCounts], assetsByCategory, assetsByCondition, monthlyBorrowActivity, lowStockAssets, recentRequests] = await Promise.all([
      query(
        `SELECT
          COUNT(*) AS total_assets,
          SUM(status = 'Available') AS available_assets,
          SUM(status = 'Borrowed') AS borrowed_assets,
          SUM(status IN ('Under Maintenance', 'Retired') OR quantity = 0) AS unavailable_assets
         FROM assets`,
      ),
      query(
        `SELECT COUNT(*) AS overdue_returns
         FROM borrow_requests
         WHERE status = 'Approved' AND expected_return_date < CURDATE()`,
      ),
      query(
        `SELECT COALESCE(categories.name, 'Uncategorized') AS name, COUNT(assets.id) AS value
         FROM assets
         LEFT JOIN categories ON assets.category_id = categories.id
         GROUP BY categories.name
         ORDER BY value DESC`,
      ),
      query(
        `SELECT asset_condition AS name, COUNT(*) AS value
         FROM assets
         GROUP BY asset_condition
         ORDER BY value DESC`,
      ),
      query(
        `SELECT DATE_FORMAT(borrow_date, '%Y-%m') AS month, COUNT(*) AS requests
         FROM borrow_requests
         WHERE borrow_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
         GROUP BY DATE_FORMAT(borrow_date, '%Y-%m')
         ORDER BY month ASC`,
      ),
      query(
        `SELECT assets.*, categories.name AS category_name, locations.name AS location_name
         FROM assets
         LEFT JOIN categories ON assets.category_id = categories.id
         LEFT JOIN locations ON assets.location_id = locations.id
         WHERE assets.quantity <= 2 OR assets.status <> 'Available'
         ORDER BY assets.quantity ASC, assets.updated_at DESC
         LIMIT 8`,
      ),
      query(
        `SELECT br.*, assets.asset_name, assets.asset_tag, users.name AS requested_by_name
         FROM borrow_requests br
         LEFT JOIN assets ON br.asset_id = assets.id
         LEFT JOIN users ON br.user_id = users.id
         ORDER BY br.created_at DESC
         LIMIT 8`,
      ),
    ]);

    res.json({
      cards: {
        totalAssets: Number(assetCounts.total_assets || 0),
        availableAssets: Number(assetCounts.available_assets || 0),
        borrowedAssets: Number(assetCounts.borrowed_assets || 0),
        unavailableAssets: Number(assetCounts.unavailable_assets || 0),
        overdueReturns: Number(overdueCounts.overdue_returns || 0),
      },
      assetsByCategory,
      assetsByCondition,
      monthlyBorrowActivity,
      lowStockAssets,
      recentRequests,
    });
  }),
);

export default router;
