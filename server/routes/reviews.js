import express from 'express';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Business from '../models/Business.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, requireRole('buyer', 'admin'), async (req, res) => {
  try {
    const { orderId, qualityRating, communicationRating, deliveryRating, comment } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.buyerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only review your own orders.' });
    }
    if (order.status !== 'Delivered') {
      return res.status(400).json({ message: 'Reviews can only be submitted after order delivery.' });
    }
    if (order.isReviewed) {
      return res.status(400).json({ message: 'You have already reviewed this order.' });
    }

    const q = Number(qualityRating);
    const c = Number(communicationRating);
    const d = Number(deliveryRating);
    const overall = Number(((q + c + d) / 3).toFixed(2));

    const review = await Review.create({
      orderId: order._id,
      buyerId: req.user._id,
      sellerId: order.sellerId,
      productId: order.productId,
      qualityRating: q,
      communicationRating: c,
      deliveryRating: d,
      overallRating: overall,
      comment: comment || '',
    });

    order.isReviewed = true;
    await order.save();

    const allReviews = await Review.find({ sellerId: order.sellerId });
    const count = allReviews.length;
    const avg = (arr, key) => Number((arr.reduce((s, r) => s + r[key], 0) / count).toFixed(2));

    await Business.findOneAndUpdate(
      { userId: order.sellerId },
      {
        ratingAvg: avg(allReviews, 'overallRating'),
        qualityAvg: avg(allReviews, 'qualityRating'),
        communicationAvg: avg(allReviews, 'communicationRating'),
        deliveryAvg: avg(allReviews, 'deliveryRating'),
        ratingCount: count,
      }
    );

    return res.status(201).json(review);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/seller/:sellerId', async (req, res) => {
  try {
    const reviews = await Review.find({ sellerId: req.params.sellerId, isVisible: { $ne: false } })
      .populate('buyerId', 'name')
      .populate('productId', 'name')
      .sort({ createdAt: -1 });
    return res.json(reviews);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
