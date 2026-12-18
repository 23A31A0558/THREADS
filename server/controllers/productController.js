const asyncHandler = require('express-async-handler');
const { validationResult } = require('express-validator');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');

/** Helper: create a stock movement record */
const recordMovement = async (productId, type, qtyChanged, prevQty, reason = '') => {
  await StockMovement.create({
    productId,
    movementType: type,
    quantityChanged: qtyChanged,
    previousQuantity: prevQty,
    newQuantity: prevQty + qtyChanged,
    reason,
  });
};

/**
 * @desc Create a new product or add stock to existing variant
 * @route POST /api/products
 * @access Private
 */
const createProduct = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    companyName,
    productType,
    size,
    colour,
    price,
    clothingCategory,
    quantity,
    rackLocation,
    minimumStockLevel,
  } = req.body;

  // Trim whitespace for string fields
  const trimmed = {
    companyName: companyName.trim(),
    productType: productType.trim(),
    size: size.trim(),
    colour: colour.trim(),
    clothingCategory: clothingCategory.trim(),
    rackLocation: rackLocation.trim(),
  };

  // Look for existing non‑deleted variant
  const existing = await Product.findOne({
    companyName: trimmed.companyName,
    productType: trimmed.productType,
    size: trimmed.size,
    colour: trimmed.colour,
    clothingCategory: trimmed.clothingCategory,
    isDeleted: false,
  });

  if (existing) {
    // Add quantity as a stock‑in operation
    const prevQty = existing.quantity;
    existing.quantity = prevQty + Number(quantity);
    // Update price / rackLocation if changed (owner may review)
    if (price && price !== existing.price) existing.price = price;
    if (rackLocation && rackLocation !== existing.rackLocation) existing.rackLocation = rackLocation;
    await existing.save();
    await recordMovement(existing._id, 'Stock In', Number(quantity), prevQty);
    return res.status(200).json(existing);
  }

  // Create a brand‑new product document
  const product = await Product.create({
    ...trimmed,
    price,
    quantity,
    minimumStockLevel: minimumStockLevel || 5,
    rackLocation,
  });
  await recordMovement(product._id, 'Stock In', Number(quantity), 0);
  res.status(201).json(product);
});

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc Get paginated & filtered list of products
 * @route GET /api/products
 */
const getProducts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    q,
    search,
    companyName,
    productType,
    size,
    colour,
    clothingCategory,
    minPrice,
    maxPrice,
    minQty,
    maxQty,
    rackLocation,
    stockStatus,
    sortBy = 'createdAt',
    order = 'desc',
  } = req.query;

  const filter = { isDeleted: false };

  // Global keyword search across main text fields (supports partial, case-insensitive, multi-token matching)
  const keyword = (q || search || '').trim();
  if (keyword) {
    const tokens = keyword.split(/\s+/).filter(Boolean);
    if (tokens.length === 1) {
      const regex = new RegExp(escapeRegex(tokens[0]), 'i');
      filter.$or = [
        { companyName: regex },
        { productType: regex },
        { size: regex },
        { colour: regex },
        { clothingCategory: regex },
      ];
    } else if (tokens.length > 1) {
      filter.$and = tokens.map((token) => {
        const regex = new RegExp(escapeRegex(token), 'i');
        return {
          $or: [
            { companyName: regex },
            { productType: regex },
            { size: regex },
            { colour: regex },
            { clothingCategory: regex },
          ],
        };
      });
    }
  }

  // Individual field filters (partial, case-insensitive)
  if (companyName) filter.companyName = new RegExp(escapeRegex(companyName.trim()), 'i');
  if (productType) filter.productType = new RegExp(escapeRegex(productType.trim()), 'i');
  if (size) filter.size = new RegExp(escapeRegex(size.trim()), 'i');
  if (colour) filter.colour = new RegExp(escapeRegex(colour.trim()), 'i');
  if (clothingCategory) filter.clothingCategory = new RegExp(escapeRegex(clothingCategory.trim()), 'i');
  if (rackLocation) filter.rackLocation = new RegExp(escapeRegex(rackLocation.trim()), 'i');

  // Price range filter
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  // Quantity range filter
  if (minQty || maxQty) {
    filter.quantity = {};
    if (minQty) filter.quantity.$gte = Number(minQty);
    if (maxQty) filter.quantity.$lte = Number(maxQty);
  }

  // Stock status filter – uses aggregation style conditions
  if (stockStatus) {
    if (stockStatus === 'in') {
      filter.quantity = { $gt: 0 };
      filter.$expr = { $gt: ['$quantity', '$minimumStockLevel'] };
    } else if (stockStatus === 'low') {
      filter.quantity = { $gt: 0 };
      filter.$expr = { $lte: ['$quantity', '$minimumStockLevel'] };
    } else if (stockStatus === 'out') {
      filter.quantity = { $lte: 0 };
    }
  }

  const sortOption = {};
  sortOption[sortBy] = order === 'asc' ? 1 : -1;

  const skip = (Number(page) - 1) * Number(limit);

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter).sort(sortOption).skip(skip).limit(Number(limit)),
  ]);

  res.json({
    page: Number(page),
    limit: Number(limit),
    total,
    pages: Math.ceil(total / limit),
    products,
  });
});

/** Get a single product by ID */
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json(product);
});

/** Update product details (excluding quantity) */
const updateProduct = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const updatable = [
    'companyName',
    'productType',
    'size',
    'colour',
    'price',
    'clothingCategory',
    'rackLocation',
    'minimumStockLevel',
  ];
  updatable.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (typeof req.body[field] === 'string') product[field] = req.body[field].trim();
      else product[field] = req.body[field];
    }
  });

  await product.save();
  res.json(product);
});

/** Soft‑delete a product */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  product.isDeleted = true;
  await product.save();
  res.json({ message: 'Product deleted' });
});

/** Record a manual stock‑in (used by dedicated form) */
const stockIn = asyncHandler(async (req, res) => {
  const { productId, quantity, price, rackLocation, reason } = req.body;
  const product = await Product.findOne({ _id: productId, isDeleted: false });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  const prevQty = product.quantity;
  product.quantity = prevQty + Number(quantity);
  if (price) product.price = price;
  if (rackLocation) product.rackLocation = rackLocation;
  await product.save();
  await recordMovement(product._id, 'Stock In', Number(quantity), prevQty, reason || 'Manual stock in');
  res.json(product);
});

/** Get movement history for a product */
const getMovements = asyncHandler(async (req, res) => {
  const movements = await StockMovement.find({ productId: req.params.id })
    .sort({ createdAt: -1 })
    .lean();
  res.json(movements);
});

/**
 * @desc Get inventory summary stats (for inventory page)
 * @route GET /api/products/stats
 * @access Private
 */
const getStats = asyncHandler(async (req, res) => {
  const totalProductsPromise = Product.distinct('_id', { isDeleted: false }).then(docs => docs.length);
  const totalQuantityPromise = Product.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: null, total: { $sum: '$quantity' } } },
    { $project: { _id: 0, total: 1 } },
  ]);
  const lowStockPromise = Product.countDocuments({
    $expr: { $lte: ['$quantity', '$minimumStockLevel'] },
    quantity: { $gt: 0 },
    isDeleted: false,
  });
  const outOfStockPromise = Product.countDocuments({ quantity: { $lte: 0 }, isDeleted: false });

  const [totalProducts, totalQtyAgg, lowStock, outOfStock] = await Promise.all([
    totalProductsPromise,
    totalQuantityPromise,
    lowStockPromise,
    outOfStockPromise,
  ]);

  const totalQuantity = totalQtyAgg[0] ? totalQtyAgg[0].total : 0;

  res.json({ totalProducts, totalQuantity, lowStock, outOfStock });
});

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  stockIn,
  getMovements,
  getStats,
};
