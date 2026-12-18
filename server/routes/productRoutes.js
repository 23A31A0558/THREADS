const express = require('express');
const { body, query } = require('express-validator');
const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  stockIn,
  getMovements,
  getStats,
} = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation chains
const productValidation = [
  body('companyName').notEmpty().withMessage('Company name is required'),
  body('productType').notEmpty().withMessage('Product type is required'),
  body('size').notEmpty().withMessage('Size is required'),
  body('colour').notEmpty().withMessage('Colour is required'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be a positive number'),
  body('clothingCategory').notEmpty().withMessage('Clothing category is required'),
  body('quantity').isInt({ min: 0 }).withMessage('Quantity must be a non‑negative integer'),
  body('rackLocation').notEmpty().withMessage('Rack location is required'),
];

router.post('/', protect, productValidation, createProduct);
router.get('/', protect, getProducts);
router.get('/stats', protect, getStats);
router.get('/:id', protect, getProductById);
const productUpdateValidation = [
  body('companyName').optional().notEmpty().withMessage('Company name is required'),
  body('productType').optional().notEmpty().withMessage('Product type is required'),
  body('size').optional().notEmpty().withMessage('Size is required'),
  body('colour').optional().notEmpty().withMessage('Colour is required'),
  body('price').optional().isFloat({ gt: 0 }).withMessage('Price must be a positive number'),
  body('clothingCategory').optional().notEmpty().withMessage('Clothing category is required'),
  body('rackLocation').optional().notEmpty().withMessage('Rack location is required'),
  body('minimumStockLevel').optional().isInt({ min: 0 }).withMessage('Minimum stock level must be non‑negative'),
];

router.put('/:id', protect, productUpdateValidation, updateProduct);
router.delete('/:id', protect, deleteProduct);
router.post('/stock-in', protect, [
  body('productId').notEmpty().withMessage('Product ID required'),
  body('quantity').isInt({ gt: 0 }).withMessage('Quantity must be >0'),
], stockIn);
router.get('/:id/movements', protect, getMovements);

module.exports = router;

