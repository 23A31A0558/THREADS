const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  movementType: { type: String, enum: ['Stock In', 'Sale', 'SALE', 'Adjustment', 'Return', 'Damage'], required: true },
  quantityChanged: { type: Number, required: true }, // positive for in, negative for out
  previousQuantity: { type: Number, required: true },
  newQuantity: { type: Number, required: true },
  reason: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('StockMovement', stockMovementSchema);

