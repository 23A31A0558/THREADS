const express = require('express');
const { body } = require('express-validator');
const {
  createSale,
  getSales,
  getSaleById,
  getSalesStats,
  getSalesAnalytics,
  cancelSale,
  returnSale,
} = require('../controllers/saleController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, [
  body('productId').isMongoId().withMessage('Valid product ID is required'),
  body('quantitySold').isInt({ min: 1 }).withMessage('Quantity sold must be a positive integer (>= 1)'),
  body('unitPrice').optional().isFloat({ gt: 0 }).withMessage('Unit price must be positive'),
  body('saleSource').optional().isIn(['STANDARD', 'POS', 'QUICK_SALE']).withMessage('Invalid sale source'),
  body('idempotencyKey').optional().isString().trim().isLength({ min: 1, max: 128 }).withMessage('Invalid idempotency key'),
], createSale);

router.get('/', protect, getSales);
router.get('/stats', protect, getSalesStats);
router.get('/analytics', protect, getSalesAnalytics);
router.get('/:id', protect, getSaleById);
router.post('/:id/cancel', protect, cancelSale);
router.post('/:id/return', protect, [
  body('quantityReturned').optional().isInt({ min: 1 }).withMessage('Return quantity must be >0'),
  body('condition').optional().isIn(['good', 'damaged']).withMessage('Condition must be good or damaged'),
], returnSale);

module.exports = router;
