const asyncHandler = require('express-async-handler');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const CustomerDemand = require('../models/CustomerDemand');

/**
 * @desc Get overview stats for dashboard
 * @route GET /api/dashboard/stats
 * @access Private
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const totalProductsPromise = Product.distinct('_id', { isDeleted: false }).then(docs => docs.length);
  const totalStockPromise = Product.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: null, totalQuantity: { $sum: '$quantity' } } },
    { $project: { _id: 0, totalQuantity: 1 } },
  ]);
  const lowStockPromise = Product.countDocuments({
    isDeleted: false,
    $expr: { $lte: ['$quantity', '$minimumStockLevel'] },
    quantity: { $gt: 0 },
  });
  const outOfStockPromise = Product.countDocuments({ isDeleted: false, quantity: { $lte: 0 } });
  // total sales revenue for current month
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const totalSalesPromise = Sale.aggregate([
    { $match: { saleDate: { $gte: startOfMonth }, status: 'completed' } },
    { $group: { _id: null, revenue: { $sum: '$totalAmount' } } },
    { $project: { _id: 0, revenue: 1 } },
  ]);

  const [totalProducts, totalStockAgg, lowStock, outOfStock, totalSalesAgg] = await Promise.all([
    totalProductsPromise,
    totalStockPromise,
    lowStockPromise,
    outOfStockPromise,
    totalSalesPromise,
  ]);

  const totalStock = totalStockAgg[0] ? totalStockAgg[0].totalQuantity : 0;
  const totalSales = totalSalesAgg[0] ? totalSalesAgg[0].revenue : 0;

  res.json({
    totalProducts,
    totalStock,
    lowStock,
    outOfStock,
    totalSales,
  });
});

/**
 * @desc Get sales overview for chart
 * @route GET /api/dashboard/sales-overview
 * @access Private
 */
const getSalesOverview = asyncHandler(async (req, res) => {
  const { period } = req.query; // e.g., 7days, 30days, 90days, thisYear
  let startDate;
  const now = new Date();
  switch (period) {
    case '7days':
      startDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30days':
      startDate = new Date(now - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90days':
      startDate = new Date(now - 90 * 24 * 60 * 60 * 1000);
      break;
    case 'thisYear':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(now - 30 * 24 * 60 * 60 * 1000);
  }

  const data = await Sale.aggregate([
    { $match: { saleDate: { $gte: startDate }, status: 'completed' } },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$saleDate' },
        },
        revenue: { $sum: '$totalAmount' },
        transactions: { $sum: 1 },
      },
    },
    { $sort: { '_id': 1 } },
    {
      $project: {
        _id: 0,
        date: '$_id',
        revenue: 1,
        transactions: 1,
      },
    },
  ]);

  res.json(data);
});

/**
 * @desc Get inventory distribution by product type (donut chart)
 */
const getInventoryDistribution = asyncHandler(async (req, res) => {
  const data = await Product.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: '$productType', count: { $sum: 1 } } },
    { $project: { _id: 0, type: '$_id', count: 1 } },
    { $sort: { count: -1 } },
  ]);
  res.json(data);
});

/**
 * @desc Get recent 5 added stock items
 */
const getRecentStock = asyncHandler(async (req, res) => {
  const recent = await Product.find({ isDeleted: false })
    .sort({ createdAt: -1 })
    .limit(5)
    .select('-__v')
    .lean();
  res.json(recent);
});

/**
 * @desc Get low‑stock items (quantity <= minimumStockLevel)
 */
const getLowStock = asyncHandler(async (req, res) => {
  const items = await Product.find({
    isDeleted: false,
    $expr: { $lte: ['$quantity', '$minimumStockLevel'] },
    quantity: { $gt: 0 },
  })
    .select('-__v')
    .lean();
  res.json(items);
});

/**
 * @desc Get top 5 customer demands sorted by demandCount
 */
const getTopDemands = asyncHandler(async (req, res) => {
  const top = await CustomerDemand.find()
    .sort({ demandCount: -1 })
    .limit(5)
    .lean();
  res.json(top);
});

/**
 * @desc Get recent 5 sales transactions with product info
 */
const getRecentSales = asyncHandler(async (req, res) => {
  const recent = await Sale.find()
    .sort({ saleDate: -1 })
    .limit(5)
    .populate('productId', 'companyName productType size colour')
    .lean();
  res.json(recent);
});

/**
 * @desc Get notifications for low/out‑of‑stock and new arrivals matching demand
 */
const getNotifications = asyncHandler(async (req, res) => {
  const low = await Product.find({
    isDeleted: false,
    $expr: { $lte: ['$quantity', '$minimumStockLevel'] },
    quantity: { $gt: 0 },
  })
    .select('companyName productType size colour quantity minimumStockLevel rackLocation')
    .lean();

  const out = await Product.find({ isDeleted: false, quantity: { $lte: 0 } })
    .select('companyName productType size colour rackLocation')
    .lean();

  // Find newly added stock that matches any existing demand (match on all fields)
  const recentStock = await Product.find({
    isDeleted: false,
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  }).lean();
  const matchDemands = [];
  for (const prod of recentStock) {
    const demand = await CustomerDemand.findOne({
      companyName: prod.companyName,
      productType: prod.productType,
      size: prod.size,
      colour: prod.colour,
      clothingCategory: prod.clothingCategory,
    }).lean();
    if (demand) {
      matchDemands.push({ product: prod, demandCount: demand.demandCount });
    }
  }

  res.json({ lowStock: low, outOfStock: out, matches: matchDemands });
});

module.exports = {
  getDashboardStats,
  getSalesOverview,
  getInventoryDistribution,
  getRecentStock,
  getLowStock,
  getTopDemands,
  getRecentSales,
  getNotifications,
};

