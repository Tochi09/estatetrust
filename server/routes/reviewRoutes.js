const express = require('express');
const Review = require('../models/Review');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    const avg = reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '0.0';
    res.json({ averageRating: Number(avg), totalReviews: reviews.length, reviews });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, authorizeRoles('Customer'), async (req, res) => {
  try {
    const { rating, comment, propertyLabel } = req.body;
    const review = await Review.create({
      customer: req.user._id,
      customerName: req.user.fullName,
      rating: Number(rating),
      comment,
      propertyLabel: propertyLabel || 'House, Lekki',
    });
    res.status(201).json(review);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:id/reply', protect, authorizeRoles('Seller', 'Admin'), async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });
    review.sellerReply = req.body.reply; await review.save();
    res.json(review);
  } catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
