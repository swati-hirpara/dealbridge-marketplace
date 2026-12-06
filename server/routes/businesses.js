import express from 'express';
import Business from '../models/Business.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { q, city, verified } = req.query;
    const filter = {};
    if (verified === 'true') filter.verified = true;
    if (city) filter.city = new RegExp(city, 'i');
    if (q) {
      filter.$or = [
        { businessName: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { city: new RegExp(q, 'i') },
        { productFocus: new RegExp(q, 'i') },
      ];
    }
    const businesses = await Business.find(filter)
      .populate('userId', 'name email mobile role')
      .sort({ verified: -1, ratingAvg: -1, createdAt: -1 });
    return res.json(businesses);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const business = await Business.findById(req.params.id).populate('userId', 'name email mobile role');
    if (!business) {
      return res.status(404).json({ message: 'Business profile not found.' });
    }
    const products = await Product.find({
      businessId: business._id,
      approvalStatus: 'approved',
    }).sort({ createdAt: -1 });

    const reviews = await Review.find({ sellerId: business.userId._id, isVisible: { $ne: false } })
      .populate('buyerId', 'name')
      .populate('productId', 'name')
      .sort({ createdAt: -1 });

    return res.json({ business, products, reviews });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/profile', protect, async (req, res) => {
  try {
    if (!req.user.businessId) {
      return res.status(404).json({ message: 'No business profile associated with this account.' });
    }
    const {
      businessName,
      ownerName,
      businessType,
      address,
      city,
      state,
      gstNumber,
      description,
      productFocus,
      establishedYear,
    } = req.body;

    const focusArray = Array.isArray(productFocus)
      ? productFocus
      : typeof productFocus === 'string'
        ? productFocus.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;

    const updated = await Business.findByIdAndUpdate(
      req.user.businessId,
      {
        ...(businessName && { businessName }),
        ...(ownerName && { ownerName }),
        ...(businessType && { businessType }),
        ...(address && { address }),
        ...(city && { city }),
        ...(state && { state }),
        ...(gstNumber !== undefined && { gstNumber: gstNumber.toUpperCase() }),
        ...(description !== undefined && { description }),
        ...(focusArray !== undefined && { productFocus: focusArray }),
        ...(establishedYear && { establishedYear: Number(establishedYear) }),
      },
      { new: true }
    );

    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/:id/report', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'Please provide a reason for reporting this account.' });
    }
    const business = await Business.findById(req.params.id);
    if (!business) {
      return res.status(404).json({ message: 'Business not found.' });
    }
    business.reports.push({ reporterId: req.user._id, reason: reason.trim() });
    await business.save();
    return res.json({ message: 'Report submitted to DealBridge Compliance Admin.' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
