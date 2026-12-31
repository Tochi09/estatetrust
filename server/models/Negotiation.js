const mongoose = require('mongoose');
const negotiationSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  salesRepName: { type: String, default: 'Ibrahim Musa' },
  lastSellerViewedAt: { type: Date },
  offeredPrice: { type: Number },
  dealStatus: { type: String, enum: ['Open', 'Accepted', 'Declined'], default: 'Open' },
  messages: [{
    senderRole: { type: String, enum: ['Customer', 'Sales Rep', 'Seller'], required: true },
    senderName: { type: String, required: true },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });
module.exports = mongoose.model('Negotiation', negotiationSchema);
