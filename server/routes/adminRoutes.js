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
    res.json({
      stats: { totalUsers: users.length, totalListings: properties.length, verifiedOwners, verificationRate, activeReps, totalBookings: bookings.length },
      users, properties,
    });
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
