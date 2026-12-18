const asyncHandler = require('express-async-handler');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const User = require('../models/User');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();

/** Helper: detect standalone MongoDB error where transactions are unsupported */
const isTransactionUnsupportedError = (err) => {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    err.code === 20 ||
    err.codeName === 'IllegalOperation' ||
    msg.includes('replica set') ||
    msg.includes('transaction numbers are only allowed') ||
    msg.includes('sessions are not supported')
  );
};

/** Helper: create a stock movement (strict when called inside a sale transaction) */
const recordMovement = async (productId, type, qtyChanged, prevQty, reason = '', session = null) => {
  const doc = {
    productId,
    movementType: type,
    quantityChanged: qtyChanged,
    previousQuantity: prevQty,
    newQuantity: prevQty + qtyChanged,
    reason,
  };
  if (session) {
    await StockMovement.create([doc], { session });
  } else {
    await StockMovement.create(doc);
  }
};

/**
 * @desc Record a new sale (and deduct inventory atomically with transaction support)
 * @route POST /api/sales
 */
const createSale = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const arr = errors.array();
    return res.status(400).json({ message: arr[0]?.msg || 'Invalid sale input', errors: arr });
  }

  const { productId, quantitySold, saleSource } = req.body;
  const rawIdempotencyKey = req.body.idempotencyKey || req.get('X-Idempotency-Key');
  const idempotencyKey =
    typeof rawIdempotencyKey === 'string' && rawIdempotencyKey.trim() !== ''
      ? rawIdempotencyKey.trim()
      : null;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return res.status(400).json({ message: 'Valid product ID is required' });
  }

  if (typeof quantitySold === 'boolean' || quantitySold === null || quantitySold === '') {
    return res.status(400).json({ message: 'Quantity sold must be a positive integer' });
  }
  const qty = Number(quantitySold);
  if (!Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ message: 'Quantity sold must be a positive integer (>= 1)' });
  }

  const normalizedSource = ['STANDARD', 'POS', 'QUICK_SALE'].includes(saleSource)
    ? saleSource
    : 'STANDARD';

  const executeSaleFlow = async (session = null) => {
    const sessionOpt = session ? { session } : {};

    if (idempotencyKey) {
      const existingSale = await Sale.findOne({ idempotencyKey }, null, sessionOpt);
      if (existingSale) {
        const err = new Error('Duplicate sale submission prevented. This sale has already been recorded.');
        err.statusCode = 409;
        err.existingSale = existingSale;
        throw err;
      }
    }

    // Atomically check available stock and deduct quantity (prevents negative inventory)
    const updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, isDeleted: false, quantity: { $gte: qty } },
      { $inc: { quantity: -qty } },
      { new: true, ...sessionOpt }
    );

    if (!updatedProduct) {
      const existing = await Product.findOne({ _id: productId, isDeleted: false }, null, sessionOpt);
      if (!existing) {
        const err = new Error('Garment not found in inventory');
        err.statusCode = 404;
        throw err;
      }
      const err = new Error(
        `Insufficient stock! Only ${existing.quantity} units available in Rack ${existing.rackLocation || 'Store'}.`
      );
      err.statusCode = 400;
      throw err;
    }

    const prevQty = updatedProduct.quantity + qty;
    // Always derive authoritative unit price and total amount on the backend
    const price = Number(updatedProduct.price);
    const totalAmount = Number((price * qty).toFixed(2));
    const snapshot = {
      companyName: updatedProduct.companyName,
      productType: updatedProduct.productType,
      size: updatedProduct.size,
      colour: updatedProduct.colour,
      clothingCategory: updatedProduct.clothingCategory,
      price,
    };

    const salePayload = {
      transactionId: uuidv4(),
      productId: updatedProduct._id,
      productSnapshot: snapshot,
      quantitySold: qty,
      unitPrice: price,
      totalAmount,
      saleSource: normalizedSource,
      recordedBy: req.user._id,
      status: 'completed',
      ...(idempotencyKey ? { idempotencyKey } : {}),
    };

    let saleDoc;
    try {
      if (session) {
        const created = await Sale.create([salePayload], { session });
        saleDoc = created[0];
      } else {
        saleDoc = await Sale.create(salePayload);
      }

      await recordMovement(
        updatedProduct._id,
        'SALE',
        -qty,
        prevQty,
        `${normalizedSource === 'QUICK_SALE' ? 'Quick Sale' : 'Sale'} ${saleDoc._id}`,
        session
      );
    } catch (innerErr) {
      // Compensate atomic stock deduction if running without a MongoDB transaction
      if (!session) {
        try {
          await Product.updateOne({ _id: updatedProduct._id }, { $inc: { quantity: qty } });
        } catch (rollbackErr) {
          console.error('Stock rollback error:', rollbackErr.message);
        }
        if (saleDoc?._id) {
          try {
            await Sale.deleteOne({ _id: saleDoc._id });
          } catch (cleanupErr) {
            console.error('Sale cleanup error:', cleanupErr.message);
          }
        }
      }

      if (innerErr.code === 11000 && innerErr.keyPattern?.idempotencyKey) {
        const dupErr = new Error('Duplicate sale submission prevented. This sale has already been recorded.');
        dupErr.statusCode = 409;
        throw dupErr;
      }
      throw innerErr;
    }

    return {
      sale: saleDoc,
      remainingStock: updatedProduct.quantity,
    };
  };

  let result;
  const session = await mongoose.startSession();
  try {
    try {
      await session.withTransaction(async () => {
        result = await executeSaleFlow(session);
      });
    } catch (txErr) {
      if (isTransactionUnsupportedError(txErr)) {
        result = await executeSaleFlow(null);
      } else {
        throw txErr;
      }
    }
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        message: err.message,
        ...(err.existingSale ? { sale: err.existingSale } : {}),
      });
    }
    throw err;
  } finally {
    await session.endSession();
  }

  return res.status(201).json({
    ...result.sale.toObject(),
    remainingStock: result.remainingStock,
  });
});

/**
 * @desc Get sales list with filters and pagination
 */
const getSales = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    q,
    productId,
    companyName,
    productType,
    startDate,
    endDate,
    sortBy = 'saleDate',
    order = 'desc',
  } = req.query;

  const filter = {};

  if (q) {
    const regex = new RegExp(q, 'i');
    filter.$or = [
      { 'productSnapshot.companyName': regex },
      { 'productSnapshot.productType': regex },
      { 'productSnapshot.size': regex },
      { 'productSnapshot.colour': regex },
      { 'productSnapshot.clothingCategory': regex },
    ];
  }
  if (productId) filter.productId = productId;
  if (companyName) filter['productSnapshot.companyName'] = new RegExp(companyName, 'i');
  if (productType) filter['productSnapshot.productType'] = new RegExp(productType, 'i');
  if (startDate || endDate) {
    filter.saleDate = {};
    if (startDate) filter.saleDate.$gte = new Date(startDate);
    if (endDate) filter.saleDate.$lte = new Date(endDate);
  }

  const sortOption = {};
  sortOption[sortBy] = order === 'asc' ? 1 : -1;

  const skip = (Number(page) - 1) * Number(limit);

  const [total, sales] = await Promise.all([
    Sale.countDocuments(filter),
    Sale.find(filter)
      .populate('productId', 'companyName productType size colour')
      .populate('recordedBy', 'name email')
      .sort(sortOption)
      .skip(skip)
      .limit(Number(limit)),
  ]);

  res.json({
    page: Number(page),
    limit: Number(limit),
    total,
    pages: Math.ceil(total / limit) || 1,
    sales,
  });
});

/**
 * @desc Get single sale details
 */
const getSaleById = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id)
    .populate('productId', 'companyName productType size colour')
    .populate('recordedBy', 'name email');
  if (!sale) {
    return res.status(404).json({ message: 'Sale not found' });
  }
  res.json(sale);
});

/**
 * @desc Get sales summary stats (today, this month)
 */
const getSalesStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todayAgg, monthAgg, totalAgg, todayCount, totalCount] = await Promise.all([
    Sale.aggregate([
      { $match: { saleDate: { $gte: startOfDay }, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Sale.aggregate([
      { $match: { saleDate: { $gte: startOfMonth }, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Sale.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Sale.countDocuments({ saleDate: { $gte: startOfDay }, status: 'completed' }),
    Sale.countDocuments({ status: 'completed' }),
  ]);

  const todayRevenue = todayAgg[0] ? todayAgg[0].total : 0;
  const monthRevenue = monthAgg[0] ? monthAgg[0].total : 0;
  const totalRevenue = totalAgg[0] ? totalAgg[0].total : 0;

  res.json({
    todaySales: todayCount,
    todayRevenue,
    totalSales: totalCount,
    totalRevenue,
    monthRevenue,
  });
});

/**
 * @desc Get analytical timeseries data
 */
const getSalesAnalytics = asyncHandler(async (req, res) => {
  const { days = 7 } = req.query;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - Number(days));

  const data = await Sale.aggregate([
    { $match: { saleDate: { $gte: startDate }, status: 'completed' } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } },
        revenue: { $sum: '$totalAmount' },
        transactions: { $sum: 1 },
        piecesSold: { $sum: '$quantitySold' },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { date: '$_id', revenue: 1, transactions: 1, piecesSold: 1, _id: 0 } },
  ]);

  res.json(data);
});

/**
 * @desc Cancel a sale (no inventory change)
 */
const cancelSale = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id);
  if (!sale) return res.status(404).json({ message: 'Sale not found' });
  if (sale.status !== 'completed') {
    return res.status(400).json({ message: 'Only completed sales can be cancelled' });
  }
  sale.status = 'cancelled';
  await sale.save();
  res.json({ message: 'Sale cancelled' });
});

/**
 * @desc Return a sale (restore stock if condition is good)
 */
const returnSale = asyncHandler(async (req, res) => {
  const { quantityReturned, condition = 'good' } = req.body;
  const sale = await Sale.findById(req.params.id);
  if (!sale) {
    return res.status(404).json({ message: 'Sale not found' });
  }
  if (sale.status !== 'completed') {
    return res.status(400).json({ message: 'Only completed sales can be returned' });
  }
  const qtyReturn = quantityReturned || sale.quantitySold;
  if (qtyReturn <= 0 || qtyReturn > sale.quantitySold) {
    return res.status(400).json({ message: 'Invalid return quantity' });
  }

  sale.status = 'returned';
  await sale.save();

  if (condition === 'good') {
    const product = await Product.findByIdAndUpdate(
      sale.productId,
      { $inc: { quantity: qtyReturn } },
      { new: true }
    );
    if (product) {
      await recordMovement(
        product._id,
        'Return',
        qtyReturn,
        product.quantity - qtyReturn,
        `Return for sale ${sale._id}`
      );
    }
  }

  res.json({ message: 'Sale marked returned and inventory updated', sale });
});

module.exports = {
  createSale,
  getSales,
  getSaleById,
  getSalesStats,
  getSalesAnalytics,
  cancelSale,
  returnSale,
};
