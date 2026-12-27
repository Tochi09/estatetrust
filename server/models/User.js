const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Customer', 'Seller', 'Sales Rep', 'Officer', 'Admin'], default: 'Customer' },
  officerId: { type: String, default: '' },
  isVerified: { type: Boolean, default: false },
  verificationCode: { type: String, default: '' },
  verificationCodeExpires: { type: Date },
  resetCode: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  activeClients: { type: Number, default: 0 },
  responseSpeed: { type: String, default: 'Replies under 30 min' },
}, { timestamps: true });
module.exports = mongoose.model('User', userSchema);
