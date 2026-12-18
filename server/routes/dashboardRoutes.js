const express = require('express');
const {
  getDashboardStats,
  getSalesOverview,
  getInventoryDistribution,
  getRecentStock,
  getLowStock,
  getTopDemands,
  getRecentSales,
  getNotifications,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/stats', protect, getDashboardStats);
router.get('/sales-overview', protect, getSalesOverview);
router.get('/inventory-distribution', protect, getInventoryDistribution);
router.get('/recent-stock', protect, getRecentStock);
router.get('/low-stock', protect, getLowStock);
router.get('/top-demands', protect, getTopDemands);
router.get('/recent-sales', protect, getRecentSales);
router.get('/notifications', protect, getNotifications);

module.exports = router;

