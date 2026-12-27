const mongoose = require('mongoose');
const reviewSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
  propertyLabel: { type: String, default: 'House, Lekki' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  sellerReply: { type: String, default: '' },
}, { timestamps: true });
module.exports = mongoose.model('Review', reviewSchema);
