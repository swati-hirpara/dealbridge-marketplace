import express from 'express';
import mongoose from 'mongoose';
import Quotation from '../models/Quotation.js';
import Product from '../models/Product.js';
import { protect, requireRole } from '../middleware/auth.js';
import { createNotification, generateCode } from '../utils/notify.js';

const router = express.Router();

router.post('/', protect, requireRole('buyer'), async (req, res) => {
  try {
    const {
      productId,
      productIds,
      requestedQuantity,
      buyerExpectedPrice,
      requiredDate,
      deliveryLocation,
      buyerNotes,
    } = req.body;

    const targetIds = Array.isArray(productIds) && productIds.length > 0
      ? productIds
      : productId
        ? [productId]
        : [];

    if (targetIds.length === 0 || !requestedQuantity || !buyerExpectedPrice || !requiredDate) {
      return res.status(400).json({ message: 'Product, quantity, expected price, and required date are required.' });
    }

    const batchId = targetIds.length > 1 ? generateCode('BATCH') : '';
    const created = [];

    for (const pid of targetIds) {
      const product = await Product.findById(pid);
      if (!product) continue;
      if (product.sellerId.toString() === req.user._id.toString()) continue;
      if (product.approvalStatus !== 'approved') continue;

      const duplicate = await Quotation.findOne({
        buyerId: req.user._id,
        sellerId: product.sellerId,
        productId: product._id,
        status: { $in: ['requested', 'quoted', 'negotiating'] },
      });
      if (duplicate) {
        created.push(duplicate);
        continue;
      }

      const quotation = await Quotation.create({
        rfqCode: generateCode('RFQ'),
        batchId,
        buyerId: req.user._id,
        sellerId: product.sellerId,
        productId: product._id,
        requestedQuantity: Number(requestedQuantity),
        buyerExpectedPrice: Number(buyerExpectedPrice),
        requiredDate: new Date(requiredDate),
        deliveryLocation: deliveryLocation || '',
        buyerNotes: buyerNotes || '',
        status: 'requested',
      });

      await createNotification({
        userId: product.sellerId,
        type: 'rfq_received',
        title: `New RFQ for ${product.name}`,
        message: `Buyer requested ${requestedQuantity} ${product.unit} at target ₹${buyerExpectedPrice}/${product.unit}.`,
        link: '/quotations',
      });

      created.push(quotation);
    }

    if (created.length === 0) {
      return res.status(400).json({ message: 'No eligible products found for RFQ.' });
    }

    return res.status(201).json({
      message: `Sent ${created.length} quotation request(s).`,
      quotations: created,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/buyer', protect, requireRole('buyer', 'admin'), async (req, res) => {
  try {
    const quotations = await Quotation.find({ buyerId: req.user._id })
      .populate({
        path: 'productId',
        populate: { path: 'businessId', select: 'businessName city state verified ratingAvg ratingCount' },
      })
      .populate('sellerId', 'name email mobile businessId')
      .sort({ createdAt: -1 });
    return res.json(quotations);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/seller', protect, requireRole('seller'), async (req, res) => {
  try {
    const quotations = await Quotation.find({ sellerId: req.user._id })
      .populate('productId')
      .populate({
        path: 'buyerId',
        select: 'name email mobile businessId',
        populate: { path: 'businessId', select: 'businessName city state verified businessType' },
      })
      .sort({ createdAt: -1 });
    return res.json(quotations);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/compare', protect, async (req, res) => {
  try {
    const quotations = await Quotation.find({
      buyerId: req.user._id,
      status: { $in: ['quoted', 'negotiating', 'accepted'] },
    })
      .populate({
        path: 'productId',
        populate: { path: 'businessId', select: 'businessName city state verified ratingAvg ratingCount deliveryAvg qualityAvg' },
      })
      .populate('sellerId', 'name email')
      .sort({ sellerQuotedPrice: 1 });

    return res.json(quotations);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/:id/respond', protect, requireRole('seller', 'admin'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid quotation ID.' });
    }
    const { sellerQuotedPrice, sellerMinQty, estimatedDeliveryDays, sellerNotes } = req.body;
    const quotation = await Quotation.findById(req.params.id).populate('productId', 'name unit');

    if (!quotation) return res.status(404).json({ message: 'Quotation not found.' });
    if (quotation.sellerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to respond to this RFQ.' });
    }
    if (!sellerQuotedPrice || Number(sellerQuotedPrice) <= 0) {
      return res.status(400).json({ message: 'Valid quoted price is required.' });
    }

    quotation.sellerQuotedPrice = Number(sellerQuotedPrice);
    quotation.sellerMinQty = Number(sellerMinQty) || quotation.requestedQuantity;
    quotation.estimatedDeliveryDays = Number(estimatedDeliveryDays) || 5;
    quotation.sellerNotes = sellerNotes || '';
    quotation.status = 'quoted';
    quotation.respondedAt = new Date();
    await quotation.save();

    await createNotification({
      userId: quotation.buyerId,
      type: 'quote_submitted',
      title: `Quotation Received for ${quotation.productId?.name || 'Product'}`,
      message: `Supplier quoted ₹${quotation.sellerQuotedPrice}/${quotation.productId?.unit || 'unit'} (${quotation.estimatedDeliveryDays} days delivery).`,
      link: '/quotations',
    });

    return res.json(quotation);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/:id/accept', protect, requireRole('buyer'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid quotation ID.' });
    }
    const quotation = await Quotation.findById(req.params.id).populate('productId', 'name');
    if (!quotation) return res.status(404).json({ message: 'Quotation not found.' });
    if (quotation.buyerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }
    if (!['quoted', 'negotiating'].includes(quotation.status)) {
      return res.status(400).json({ message: 'This quotation cannot be accepted in its current state.' });
    }
    quotation.status = 'accepted';
    await quotation.save();
    await createNotification({
      userId: quotation.sellerId,
      type: 'quotation_accepted',
      title: `Quotation Accepted (${quotation.rfqCode})`,
      message: `The buyer accepted your quotation for ${quotation.productId?.name || 'product'}.`,
      link: '/quotations',
    });
    return res.json(quotation);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/:id/reject', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid quotation ID.' });
    }
    const quotation = await Quotation.findById(req.params.id).populate('productId', 'name');
    if (!quotation) return res.status(404).json({ message: 'Quotation not found.' });

    const isBuyer = quotation.buyerId.toString() === req.user._id.toString();
    const isSeller = quotation.sellerId.toString() === req.user._id.toString();
    if (!isBuyer && !isSeller && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    quotation.status = 'rejected';
    await quotation.save();

    const notifyTarget = isBuyer ? quotation.sellerId : quotation.buyerId;
    await createNotification({
      userId: notifyTarget,
      type: 'negotiation_rejected',
      title: `Quotation Declined (${quotation.rfqCode})`,
      message: `Quotation for ${quotation.productId?.name || 'product'} was marked rejected.`,
      link: '/quotations',
    });

    return res.json(quotation);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
