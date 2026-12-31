const express = require('express');
const Negotiation = require('../models/Negotiation');
const Property = require('../models/Property');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

const populateThread = (query) => query.populate('property').populate('customer', 'fullName email');

const canAccessThread = (thread, user) => {
  if (user.role === 'Admin') return true;
  if (user.role === 'Customer') return thread.customer?._id?.toString() === user._id.toString()
    || thread.customer?.toString() === user._id.toString();
  if (user.role === 'Sales Rep') {
    const assignedRep = thread.property?.salesRep;
    return assignedRep?.toString() === user._id.toString();
  }
  if (user.role === 'Seller') {
    const propertySeller = thread.property?.seller;
    return propertySeller?.toString() === user._id.toString();
  }
  return false;
};

router.get('/sales-reps', async (req, res) => {
  try { res.json(await User.find({ role: 'Sales Rep', isActive: true }).select('fullName email phone responseSpeed activeClients')); }
  catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/', protect, async (req, res) => {
  try {
    let threads;
    if (req.user.role === 'Customer') {
      threads = await populateThread(Negotiation.find({ customer: req.user._id }).sort({ updatedAt: -1 }));
    } else if (req.user.role === 'Sales Rep') {
      const propertyIds = await Property.find({ salesRep: req.user._id }).distinct('_id');
      threads = await populateThread(Negotiation.find({ property: { $in: propertyIds } }).sort({ updatedAt: -1 }));
    } else if (req.user.role === 'Seller') {
      const propertyIds = await Property.find({ seller: req.user._id }).distinct('_id');
      threads = await populateThread(Negotiation.find({ property: { $in: propertyIds } }).sort({ updatedAt: -1 }));
    } else if (req.user.role === 'Admin') {
      threads = await populateThread(Negotiation.find().sort({ updatedAt: -1 }));
    } else {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json(threads);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/property/:propertyId', protect, async (req, res) => {
  try {
    if (!['Customer', 'Sales Rep', 'Seller', 'Admin'].includes(req.user.role)) return res.status(403).json({ message: 'Access denied' });
    if (req.user.role === 'Customer') {
      const property = await Property.findById(req.params.propertyId);
      if (!property) return res.status(404).json({ message: 'Property not found' });
      let thread = await Negotiation.findOne({ property: property._id, customer: req.user._id });
      if (!thread) {
        const assignedRep = property.salesRep ? await User.findById(property.salesRep).select('fullName') : null;
        const salesRepName = assignedRep?.fullName || 'Ibrahim Musa';
        thread = await Negotiation.create({
          property: property._id,
          customer: req.user._id,
          salesRepName,
          messages: [{ senderRole: 'Sales Rep', senderName: salesRepName, text: 'Hello! All ownership documents for this property have been verified. Feel free to make an offer or book an inspection.' }],
        });
      }
      return res.json(await populateThread(Negotiation.findById(thread._id)));
    }

    const threadFilter = { property: req.params.propertyId };
    if (req.user.role === 'Seller') {
      threadFilter.property = { $in: await Property.find({ seller: req.user._id }).distinct('_id') };
    }
    const thread = await populateThread(Negotiation.findOne(threadFilter).sort({ updatedAt: -1 }));
    if (!thread || !canAccessThread(thread, req.user)) return res.status(404).json({ message: 'Negotiation not found' });
    res.json(thread);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:id/message', protect, async (req, res) => {
  try {
    const thread = await populateThread(Negotiation.findById(req.params.id));
    if (!thread) return res.status(404).json({ message: 'Negotiation not found' });
    if (!canAccessThread(thread, req.user)) return res.status(403).json({ message: 'You are not a participant in this negotiation' });

    const { text, offerAmount } = req.body;
    if (offerAmount !== undefined) {
      const amount = Number(offerAmount);
      if (req.user.role !== 'Customer') return res.status(403).json({ message: 'Only the customer can make an offer' });
      if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'Offer must be a positive amount' });
    } else if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Message text is required' });
    }

    const messageText = offerAmount !== undefined
      ? `My offer is NGN ${Number(offerAmount).toLocaleString()}.`
      : text.trim();
    const senderRole = req.user.role === 'Customer' ? 'Customer' : req.user.role === 'Seller' ? 'Seller' : 'Sales Rep';
    thread.messages.push({ senderRole, senderName: req.user.fullName, text: messageText });
    if (offerAmount !== undefined) {
      thread.offeredPrice = Number(offerAmount);
      const counter = Math.round(Number(offerAmount) * 1.12);
      thread.messages.push({ senderRole: 'Sales Rep', senderName: thread.salesRepName || 'Ibrahim Musa', text: `Thank you. The owner can come down to NGN ${counter.toLocaleString()}. Shall we proceed?` });
    }
    await thread.save();
    res.json(await populateThread(Negotiation.findById(thread._id)));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:id/read', protect, async (req, res) => {
  try {
    const thread = await populateThread(Negotiation.findById(req.params.id));
    if (!thread) return res.status(404).json({ message: 'Negotiation not found' });
    if (req.user.role !== 'Seller' || !canAccessThread(thread, req.user)) {
      return res.status(403).json({ message: 'Only the listing seller can mark this inquiry as read' });
    }
    thread.lastSellerViewedAt = new Date();
    await thread.save();
    res.json({ message: 'Inquiry marked as read' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:id/accept', protect, async (req, res) => {
  try {
    const thread = await populateThread(Negotiation.findById(req.params.id));
    if (!thread) return res.status(404).json({ message: 'Negotiation not found' });
    const isCustomerOwner = req.user.role === 'Customer'
      && (thread.customer?._id?.toString() === req.user._id.toString() || thread.customer?.toString() === req.user._id.toString());
    if (!isCustomerOwner) return res.status(403).json({ message: 'Only the customer in this negotiation can accept the deal' });
    if (thread.dealStatus === 'Accepted') return res.status(409).json({ message: 'This deal has already been accepted' });

    thread.dealStatus = 'Accepted';
    thread.messages.push({ senderRole: 'Customer', senderName: req.user.fullName, text: 'Deal accepted! Proceeding to inspection and documentation.' });
    await thread.save();
    res.json(await populateThread(Negotiation.findById(thread._id)));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
