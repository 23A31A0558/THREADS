const mongoose = require('mongoose');

const demandSchema = new mongoose.Schema({
  companyName: { type: String, required: true },
  productType: { type: String, required: true },
  size: { type: String, required: true },
  colour: { type: String, required: true },
  clothingCategory: { type: String, required: true },
  demandCount: { type: Number, default: 1 },
}, { timestamps: true });

module.exports = mongoose.model('CustomerDemand', demandSchema);

