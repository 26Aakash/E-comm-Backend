const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  }
}, {
  timestamps: true
});

// Compound index to ensure one cart item per user-product combination
cartSchema.index({ userId: 1, productId: 1 }, { unique: true });

// Index for efficient user cart queries
cartSchema.index({ userId: 1 });

// Virtual for total price (quantity * product price)
cartSchema.virtual('totalPrice').get(function() {
  return this.quantity * (this.product?.price || 0);
});

// Ensure virtual fields are serialized
cartSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Cart', cartSchema);
