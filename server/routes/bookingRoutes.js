const express = require('express');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();
const validTimeSlots = ['10:00 AM', '12:30 PM', '3:00 PM'];

router.post('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Customer') return res.status(403).json({ message: 'Only customers can book inspections' });
    const { propertyId, date, timeSlot, note } = req.body;
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'A valid inspection date is required' });
    }
    const selectedDate = new Date(`${date}T00:00:00.000Z`);
    if (!Number.isFinite(selectedDate.getTime()) || selectedDate.toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ message: 'A valid inspection date is required' });
    }
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (date < today) return res.status(400).json({ message: 'Date cannot be in the past' });
    if (!validTimeSlots.includes(timeSlot)) return res.status(400).json({ message: 'Choose a valid inspection time slot' });
    if (!/^[a-f\d]{24}$/i.test(String(propertyId || ''))) return res.status(400).json({ message: 'A valid property is required' });
    const property = await Property.findById(propertyId);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    const booking = await Booking.create({ customer: req.user._id, property: propertyId, date, timeSlot, note });
    res.status(201).json({ message: 'Booking confirmed. Seller has been notified.', booking });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'Customer') {
      filter = { customer: req.user._id };
    } else if (req.user.role === 'Seller') {
      filter = { property: { $in: await Property.find({ seller: req.user._id }).distinct('_id') } };
    } else if (req.user.role === 'Sales Rep') {
      filter = { property: { $in: await Property.find({ salesRep: req.user._id }).distinct('_id') } };
    } else if (!['Officer', 'Admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const bookings = await Booking.find(filter).populate('customer', 'fullName email phone').populate('property', 'title location address price').sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
