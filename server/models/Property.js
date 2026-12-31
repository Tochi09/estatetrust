const mongoose = require('mongoose');
const propertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  location: { type: String, required: true },
  state: { type: String, enum: ['Lagos', 'Abuja'], default: 'Lagos' },
  address: { type: String, required: true },
  price: { type: Number, required: true },
  listingCategory: { type: String, enum: ['House for sale', 'Flat for rent', 'Land for sale', 'Shop', 'Duplex'], default: 'House for sale' },
  pricePeriod: { type: String, default: 'total' },
  bedrooms: { type: Number, default: 0 },
  bathrooms: { type: Number, default: 0 },
  size: { type: String, default: '500 sqm' },
  images: [{ type: String }],
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  salesRep: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isCustomerVerificationRequest: { type: Boolean, default: false },
  status: { type: String, enum: ['Pending', 'Verified', 'Rejected', 'Site Visit Requested'], default: 'Pending' },
  documents: {
    govId: { status: { type: String, enum: ['Uploaded', 'Missing'], default: 'Missing' }, fileUrl: { type: String, default: '' } },
    cOfO: { status: { type: String, enum: ['Uploaded', 'Missing'], default: 'Missing' }, fileUrl: { type: String, default: '' } },
    surveyPlan: { status: { type: String, enum: ['Uploaded', 'Missing'], default: 'Missing' }, fileUrl: { type: String, default: '' } },
    deedOfAssignment: { status: { type: String, enum: ['Uploaded', 'Missing'], default: 'Missing' }, fileUrl: { type: String, default: '' } },
  },
  registryComparison: {
    registryReference: { type: String, default: 'LAG/2021/04418' },
    registeredOwner: { type: String, default: '' },
    plotSize: { type: String, default: '648 sqm' },
  },
  officerChecks: {
    identityConfirmed: { type: Boolean, default: false },
    titleMatchesRegistry: { type: Boolean, default: false },
    surveyMatchesLocation: { type: Boolean, default: false },
    noDisputeFound: { type: Boolean, default: false },
  },
  officerRemarks: { type: String, default: '' },
}, { timestamps: true });
module.exports = mongoose.model('Property', propertySchema);
