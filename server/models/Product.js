const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true },
    productType: { type: String, required: true },
    size: { type: String, required: true },
    colour: { type: String, required: true },
    price: { type: Number, required: true },
    clothingCategory: { type: String, required: true },
    quantity: { type: Number, required: true, default: 0 },
    rackLocation: { type: String, default: 'Warehouse' },
    isDeleted: { type: Boolean, default: false },
    minimumStockLevel: { type: Number, default: 5 },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate variants
productSchema.index(
  { companyName: 1, productType: 1, size: 1, colour: 1, clothingCategory: 1 },
  { unique: true }
);

module.exports = mongoose.model('Product', productSchema);
