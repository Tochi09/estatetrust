const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();
const generateToken = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });

router.post('/register', async (req, res) => {
  try {
    const { fullName, email, phone, password, role, officerId } = req.body;
    const allowedRoles = ['Customer', 'Seller', 'Sales Rep', 'Officer'];
    const assignedRole = role || 'Customer';
    if (!allowedRoles.includes(assignedRole)) {
      return res.status(400).json({ message: assignedRole === 'Admin'
        ? 'Admin accounts can only be created by an existing administrator'
        : 'Choose a valid account role' });
    }
    if (!fullName || !email || !phone || !password) return res.status(400).json({ message: 'All fields are required' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(400).json({ message: 'Email already registered. Please login.' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const user = await User.create({
      fullName, email: email.toLowerCase(), phone, password: hashedPassword,
      role: assignedRole, officerId: assignedRole === 'Officer' ? officerId || 'LAG-0099' : '',
      isVerified: false, verificationCode: code,
    });
    res.status(201).json({
      message: 'Account created. Verification code sent.',
      email: user.email,
      ...(process.env.NODE_ENV !== 'production' ? { devCode: code } : {}),
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.verificationCode !== code) return res.status(400).json({ message: 'Invalid verification code' });
    user.isVerified = true; user.verificationCode = ''; await user.save();
    res.json({ message: 'Email verified', token: generateToken(user), user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, officerId: user.officerId } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/resend-code', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationCode = code; await user.save();
    res.json({
      message: 'New 6-digit code sent',
      ...(process.env.NODE_ENV !== 'production' ? { devCode: code } : {}),
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, role, officerId } = req.body;
    const allowedRoles = ['Customer', 'Seller', 'Sales Rep', 'Officer', 'Admin'];
    if (!allowedRoles.includes(role)) return res.status(400).json({ message: 'Choose a valid sign-in role' });
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user) return res.status(400).json({ message: 'Invalid email or password' });
    if (!user.isActive) return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.' });
    if (!user.isVerified) return res.status(403).json({ message: 'Please verify your email first', unverified: true, email: user.email });
    if (!(await bcrypt.compare(password, user.password))) return res.status(400).json({ message: 'Invalid email or password' });
    if (user.role !== role) return res.status(403).json({ message: `This account is registered as ${user.role}. Choose the ${user.role} sign-in role.` });
    if (user.role === 'Officer' && (!officerId || user.officerId.toUpperCase() !== officerId.trim().toUpperCase())) {
      return res.status(403).json({ message: 'Invalid Officer ID' });
    }
    res.json({ token: generateToken(user), user: { id: user._id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role, officerId: user.officerId } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'No account found with that email' });
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetCode = resetCode; await user.save();
    res.json({
      message: 'Reset code sent to your email',
      ...(process.env.NODE_ENV !== 'production' ? { devCode: resetCode } : {}),
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/change-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user || user.resetCode !== code) return res.status(400).json({ message: 'Invalid reset code' });
    user.password = await bcrypt.hash(newPassword, 10); user.resetCode = ''; await user.save();
    res.json({ message: 'Password changed successfully. Please login with new password.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
