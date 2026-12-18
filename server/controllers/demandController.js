const asyncHandler = require('express-async-handler');
const CustomerDemand = require('../models/CustomerDemand');

// @desc Get all customer demands
// @route GET /api/demands
// @access Private
const getDemands = asyncHandler(async (req, res) => {
  const demands = await CustomerDemand.find().sort({ demandCount: -1, updatedAt: -1 });
  res.json(demands);
});

// @desc Add or increment a customer demand
// @route POST /api/demands
// @access Private
const recordDemand = asyncHandler(async (req, res) => {
  const { companyName, productType, size, colour, clothingCategory, demandCount = 1 } = req.body;

  if (!companyName || !productType || !size || !colour || !clothingCategory) {
    res.status(400);
    throw new Error('Please fill all required demand fields');
  }

  // Find if matching demand exists
  let demand = await CustomerDemand.findOne({
    companyName: { $regex: new RegExp(`^${companyName.trim()}$`, 'i') },
    productType: { $regex: new RegExp(`^${productType.trim()}$`, 'i') },
    size: { $regex: new RegExp(`^${size.trim()}$`, 'i') },
    colour: { $regex: new RegExp(`^${colour.trim()}$`, 'i') },
    clothingCategory: { $regex: new RegExp(`^${clothingCategory.trim()}$`, 'i') },
  });

  if (demand) {
    demand.demandCount += Number(demandCount);
    await demand.save();
    return res.status(200).json(demand);
  }

  demand = await CustomerDemand.create({
    companyName: companyName.trim(),
    productType: productType.trim(),
    size: size.trim(),
    colour: colour.trim(),
    clothingCategory: clothingCategory.trim(),
    demandCount: Number(demandCount) || 1,
  });

  res.status(201).json(demand);
});

// @desc Delete a demand
// @route DELETE /api/demands/:id
// @access Private
const deleteDemand = asyncHandler(async (req, res) => {
  const demand = await CustomerDemand.findById(req.params.id);
  if (!demand) {
    res.status(404);
    throw new Error('Demand not found');
  }
  await demand.deleteOne();
  res.json({ message: 'Demand removed successfully' });
});

module.exports = {
  getDemands,
  recordDemand,
  deleteDemand,
};

