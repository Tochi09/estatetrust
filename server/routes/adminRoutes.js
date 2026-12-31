const express = require('express');
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/overview', protect, authorizeRoles('Admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    const properties = await Property.find().populate('seller', 'fullName email').sort({ createdAt: -1 });
    const bookings = await Booking.find();
    const verifiedOwners = properties.filter((p) => p.status === 'Verified').length;
    const activeReps = users.filter((u) => u.role === 'Sales Rep' && u.isActive).length;
    const verificationRate = properties.length > 0 ? Math.round((verifiedOwners / properties.length) * 100) : 0;
    const roleCounts = users.reduce((counts, user) => {
      if (user.isActive) counts[user.role] = (counts[user.role] || 0) + 1;
      return counts;
    }, {});
    res.json({
      stats: {
        totalUsers: users.length, totalListings: properties.length, verifiedOwners,
        verificationRate, activeReps, totalBookings: bookings.length,
        pendingInspections: bookings.filter((booking) => booking.status === 'Pending').length,
        roleCounts,
      },
      users, properties,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/properties/:id/status', protect, authorizeRoles('Admin'), async (req, res) => {
  try {
    const allowedStatuses = ['Pending', 'Verified', 'Rejected', 'Site Visit Requested'];
    if (!allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ message: 'Choose a valid property status' });
    }
    const property = await Property.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true },
    );
    if (!property) return res.status(404).json({ message: 'Property not found' });
    res.json(property);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/users/:id/role', protect, authorizeRoles('Admin'), async (req, res) => {
  try { res.json(await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select('-password')); }
  catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/users/:id/toggle-status', protect, authorizeRoles('Admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    user.isActive = !user.isActive; await user.save();
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
