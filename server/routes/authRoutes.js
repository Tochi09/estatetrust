const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const router = express.Router();
const generateToken = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[character]));

const sendVerificationEmail = async (user, code) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('Email delivery is not configured');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  await transporter.sendMail({
    from: `"EstateTrust Real Estate" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: 'Verify your EstateTrust email address',
    text: `Your EstateTrust verification code is ${code}. It expires in 10 minutes.`,
    html: `
      <div style="margin:0;padding:36px 16px;background:#F4F5F7;font-family:Arial,sans-serif;color:#10233D">
        <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E7E8EC;border-radius:18px;overflow:hidden">
          <div style="height:5px;background:#C59B27"></div>
          <div style="padding:32px">
            <p style="margin:0 0 10px;color:#C59B27;font-size:12px;font-weight:bold;letter-spacing:2px">ESTATETRUST REAL ESTATE</p>
            <h1 style="margin:0 0 14px;color:#0B1F3A;font-size:25px">Verify your email</h1>
            <p style="margin:0 0 22px;line-height:1.6">Hello ${escapeHtml(user.fullName)}, enter this code to complete your account registration.</p>
            <div style="padding:18px;border-radius:12px;background:#F4F5F7;color:#0B1F3A;text-align:center;font-size:32px;font-weight:bold;letter-spacing:9px">${code}</div>
            <p style="margin:20px 0 0;color:#667085;font-size:13px">This code expires in 10 minutes. If you didn't request an EstateTrust account, you can ignore this email.</p>
          </div>
        </div>
      </div>`,
  });
};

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
      isVerified: false,
      verificationCode: code,
      verificationCodeExpires: new Date(Date.now() + 10 * 60 * 1000),
    });
    try {
      await sendVerificationEmail(user, code);
    } catch (err) {
      console.error('Registration verification email delivery failed');
      return res.status(503).json({
        requiresVerification: true,
        email: user.email,
        message: 'Your account was created, but the verification email could not be sent. Please request a new code.',
      });
    }
    res.status(201).json({
      requiresVerification: true,
      email: user.email,
      message: 'Verification code sent to your email',
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isVerified) return res.status(400).json({ message: 'This email address is already verified. Please sign in.' });
    if (user.verificationCode !== code) return res.status(400).json({ message: 'Invalid verification code' });
    if (!user.verificationCodeExpires || user.verificationCodeExpires.getTime() <= Date.now()) {
      return res.status(400).json({ message: 'Verification code expired. Request a new code to continue.' });
    }
    user.isVerified = true;
    user.verificationCode = '';
    user.verificationCodeExpires = undefined;
    await user.save();
    res.json({
      message: 'Email verified',
      token: generateToken(user),
      user: { id: user._id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role, officerId: user.officerId },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/resend-code', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isVerified) return res.status(400).json({ message: 'This email address is already verified. Please sign in.' });
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationCode = code;
    user.verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    try {
      await sendVerificationEmail(user, code);
    } catch (err) {
      console.error('Resent verification email delivery failed');
      return res.status(503).json({ message: 'Could not send the verification email. Please try again shortly.' });
    }
    res.json({ message: 'A new verification code was sent to your email' });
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
    if (!(await bcrypt.compare(password, user.password))) return res.status(400).json({ message: 'Invalid email or password' });
    if (user.role !== role) return res.status(403).json({ message: `This account is registered as ${user.role}. Choose the ${user.role} sign-in role.` });
    if (user.role === 'Officer' && (!officerId || user.officerId.toUpperCase() !== officerId.trim().toUpperCase())) {
      return res.status(403).json({ message: 'Invalid Officer ID' });
    }
    if (!user.isVerified) {
      return res.status(403).json({
        requiresVerification: true,
        email: user.email,
        message: 'Please verify your email address first.',
      });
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
