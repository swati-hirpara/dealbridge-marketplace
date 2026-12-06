import express from 'express';
import mongoose from 'mongoose';
import Negotiation from '../models/Negotiation.js';
import Quotation from '../models/Quotation.js';
import { protect, requireRole } from '../middleware/auth.js';
import { createNotification, generateCode } from '../utils/notify.js';

const router = express.Router();

const populateNegotiation = (query) =>
  query
    .populate({
      path: 'productId',
      select: 'name category unit expectedPrice images availableQuantity minOrderQuantity deliveryDays location',
    })
    .populate({
      path: 'buyerId',
      select: 'name email mobile businessId',
      populate: { path: 'businessId', select: 'businessName city state verified businessType' },
    })
    .populate({
      path: 'sellerId',
      select: 'name email mobile businessId',
      populate: { path: 'businessId', select: 'businessName city state verified businessType ratingAvg' },
    })
    .populate('quotationId');

router.post('/start', protect, requireRole('buyer'), async (req, res) => {
  try {
    const { quotationId, proposedPrice, quantity, message } = req.body;
    const quotation = await Quotation.findById(quotationId).populate('productId');
    if (!quotation) return res.status(404).json({ message: 'Quotation not found.' });

    const isBuyer = quotation.buyerId.toString() === req.user._id.toString();
    const isSeller = quotation.sellerId.toString() === req.user._id.toString();
    if (!isBuyer && !isSeller) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const existing = await Negotiation.findOne({ quotationId: quotation._id });
    if (existing) {
      const populatedExisting = await populateNegotiation(Negotiation.findById(existing._id));
      return res.json(populatedExisting);
    }

    const initialPrice = quotation.sellerQuotedPrice || quotation.productId.expectedPrice;
    const offerPrice = proposedPrice ? Number(proposedPrice) : quotation.buyerExpectedPrice;
    const qty = quantity ? Number(quantity) : quotation.requestedQuantity;

    const history = [
      {
        round: 1,
        senderRole: 'seller',
        senderId: quotation.sellerId,
        proposedPrice: initialPrice,
        quantity: qty,
        message: quotation.sellerNotes || 'Initial supplier quotation submitted.',
        action: 'initial',
      },
      {
        round: 2,
        senderRole: isSeller ? 'seller' : 'buyer',
        senderId: req.user._id,
        proposedPrice: offerPrice,
        quantity: qty,
        message: message || `Proposed ₹${offerPrice}/${quotation.productId.unit} for ${qty} ${quotation.productId.unit}.`,
        action: 'offer',
      },
    ];

    const negotiation = await Negotiation.create({
      negotiationCode: generateCode('NEG'),
      quotationId: quotation._id,
      buyerId: quotation.buyerId,
      sellerId: quotation.sellerId,
      productId: quotation.productId._id,
      quantity: qty,
      initialPrice,
      currentOfferPrice: offerPrice,
      currentProposer: isSeller ? 'seller' : 'buyer',
      status: 'active',
      history,
    });

    quotation.status = 'negotiating';
    await quotation.save();

    const recipient = isBuyer ? quotation.sellerId : quotation.buyerId;
    await createNotification({
      userId: recipient,
      type: 'counter_offer',
      title: `Negotiation Started (${negotiation.negotiationCode})`,
      message: `${isBuyer ? 'Buyer' : 'Seller'} proposed ₹${offerPrice}/${quotation.productId.unit} for ${quotation.productId.name}.`,
      link: `/negotiations?id=${negotiation._id}`,
    });

    const populated = await populateNegotiation(Negotiation.findById(negotiation._id));
    return res.status(201).json(populated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/', protect, async (req, res) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ buyerId: req.user._id }, { sellerId: req.user._id }] };

    const negotiations = await populateNegotiation(
      Negotiation.find(filter).sort({ updatedAt: -1 })
    );
    return res.json(negotiations);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:id/advisor', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid negotiation ID.' });
    }
    const neg = await Negotiation.findById(req.params.id).populate('productId');
    if (!neg) return res.status(404).json({ message: 'Negotiation not found.' });
    const isParty =
      neg.buyerId.toString() === req.user._id.toString() ||
      neg.sellerId.toString() === req.user._id.toString();
    if (!isParty && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const product = neg.productId;
    const base = neg.initialPrice || product.expectedPrice;
    const qty = neg.quantity;

    let volumeDiscount = 0.04;
    let volumeTierLabel = 'Standard Bulk Lot';
    if (qty >= 5000) {
      volumeDiscount = 0.14;
      volumeTierLabel = 'Factory Contract Tier (5,000+ units)';
    } else if (qty >= 2000) {
      volumeDiscount = 0.1;
      volumeTierLabel = 'Full Truckload Tier (2,000+ units)';
    } else if (qty >= 500) {
      volumeDiscount = 0.07;
      volumeTierLabel = 'Wholesale Volume Tier (500+ units)';
    }

    const peerDeals = await Negotiation.find({
      status: { $in: ['accepted', 'converted'] },
      finalPrice: { $ne: null },
    })
      .populate('productId', 'category expectedPrice')
      .limit(20);

    const categoryDeals = peerDeals.filter((d) => d.productId?.category === product.category);
    const avgDiscount =
      categoryDeals.length > 0
        ? categoryDeals.reduce((sum, d) => sum + (d.initialPrice - d.finalPrice) / Math.max(1, d.initialPrice), 0) /
          categoryDeals.length
        : volumeDiscount;

    const fairMin = Math.max(1, Math.round(base * (1 - Math.max(volumeDiscount, avgDiscount) - 0.03)));
    const fairMax = Math.max(fairMin + 1, Math.round(base * (1 - volumeDiscount * 0.45)));
    const recommendedOffer =
      req.user.role === 'buyer'
        ? Math.max(fairMin, Math.round((fairMin + neg.currentOfferPrice) / 2))
        : Math.min(base, Math.round((fairMax + neg.currentOfferPrice) / 2));

    const savingsPotentialPct = Number((((base - recommendedOffer) / Math.max(1, base)) * 100).toFixed(1));

    const strategyTip =
      req.user.role === 'buyer'
        ? `Based on ${volumeTierLabel} and ${categoryDeals.length || 3} comparable ${product.category} settlements, targeting ₹${recommendedOffer}/${product.unit} achieves ~${savingsPotentialPct}% savings below initial quote.`
        : `Holding near ₹${recommendedOffer}/${product.unit} preserves margin while staying competitive for ${volumeTierLabel}.`;

    return res.json({
      initialPrice: base,
      currentOfferPrice: neg.currentOfferPrice,
      fairMin,
      fairMax,
      recommendedOffer,
      volumeTierLabel,
      savingsPotentialPct,
      comparableDealsCount: categoryDeals.length,
      strategyTip,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid negotiation ID.' });
    }
    const neg = await populateNegotiation(Negotiation.findById(req.params.id));
    if (!neg) return res.status(404).json({ message: 'Negotiation not found.' });
    const isParty =
      neg.buyerId._id.toString() === req.user._id.toString() ||
      neg.sellerId._id.toString() === req.user._id.toString() ||
      req.user.role === 'admin';
    if (!isParty) return res.status(403).json({ message: 'Unauthorized.' });
    return res.json(neg);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/:id/offer', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid negotiation ID.' });
    }
    const { proposedPrice, quantity, message } = req.body;
    const neg = await Negotiation.findById(req.params.id).populate('productId', 'name unit');
    if (!neg) return res.status(404).json({ message: 'Negotiation not found.' });
    if (neg.status !== 'active') {
      return res.status(400).json({ message: `Negotiation is already ${neg.status}.` });
    }

    const isBuyer = neg.buyerId.toString() === req.user._id.toString();
    const isSeller = neg.sellerId.toString() === req.user._id.toString();
    if (!isBuyer && !isSeller) return res.status(403).json({ message: 'Unauthorized.' });

    const senderRole = isBuyer ? 'buyer' : 'seller';
    if (neg.currentProposer === senderRole) {
      return res.status(400).json({ message: 'Waiting for the other business to respond to your latest offer.' });
    }

    const price = Number(proposedPrice);
    if (!price || price <= 0) {
      return res.status(400).json({ message: 'Please enter a valid positive offer price.' });
    }

    const qty = quantity ? Number(quantity) : neg.quantity;
    const nextRound = neg.history.length + 1;

    neg.history.push({
      round: nextRound,
      senderRole,
      senderId: req.user._id,
      proposedPrice: price,
      quantity: qty,
      message: message || `${senderRole === 'buyer' ? 'Buyer offer' : 'Seller counteroffer'}: ₹${price}/${neg.productId?.unit || 'unit'}.`,
      action: 'counter',
    });

    neg.currentOfferPrice = price;
    neg.currentProposer = senderRole;
    neg.quantity = qty;
    await neg.save();

    const recipient = isBuyer ? neg.sellerId : neg.buyerId;
    await createNotification({
      userId: recipient,
      type: 'counter_offer',
      title: `Counteroffer Received (${neg.negotiationCode})`,
      message: `${isBuyer ? 'Buyer' : 'Seller'} offered ₹${price}/${neg.productId?.unit || 'unit'} for ${neg.productId?.name || 'product'}.`,
      link: `/negotiations?id=${neg._id}`,
    });

    const populated = await populateNegotiation(Negotiation.findById(neg._id));
    return res.json(populated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/:id/accept', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid negotiation ID.' });
    }
    const neg = await Negotiation.findById(req.params.id).populate('productId', 'name unit');
    if (!neg) return res.status(404).json({ message: 'Negotiation not found.' });
    if (neg.status !== 'active') {
      return res.status(400).json({ message: `Negotiation is already ${neg.status}.` });
    }

    const isBuyer = neg.buyerId.toString() === req.user._id.toString();
    const isSeller = neg.sellerId.toString() === req.user._id.toString();
    if (!isBuyer && !isSeller) return res.status(403).json({ message: 'Unauthorized.' });

    const senderRole = isBuyer ? 'buyer' : 'seller';
    if (neg.currentProposer === senderRole) {
      return res.status(400).json({ message: 'You cannot accept your own pending proposal. Wait for counterparty acceptance.' });
    }

    neg.finalPrice = neg.currentOfferPrice;
    neg.status = 'accepted';
    neg.history.push({
      round: neg.history.length + 1,
      senderRole,
      senderId: req.user._id,
      proposedPrice: neg.currentOfferPrice,
      quantity: neg.quantity,
      message: req.body.message || `Accepted final deal at ₹${neg.currentOfferPrice}/${neg.productId?.unit || 'unit'}.`,
      action: 'accept',
    });
    await neg.save();

    await Quotation.findByIdAndUpdate(neg.quotationId, { status: 'accepted' });

    const recipient = isBuyer ? neg.sellerId : neg.buyerId;
    await createNotification({
      userId: recipient,
      type: 'negotiation_accepted',
      title: `Deal Finalised at ₹${neg.finalPrice}/${neg.productId?.unit || 'unit'}!`,
      message: `${isBuyer ? 'Buyer' : 'Seller'} accepted your offer for ${neg.productId?.name || 'product'} (${neg.negotiationCode}).`,
      link: `/negotiations?id=${neg._id}`,
    });

    const populated = await populateNegotiation(Negotiation.findById(neg._id));
    return res.json(populated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/:id/reject', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid negotiation ID.' });
    }
    const neg = await Negotiation.findById(req.params.id).populate('productId', 'name');
    if (!neg) return res.status(404).json({ message: 'Negotiation not found.' });
    if (neg.status !== 'active') {
      return res.status(400).json({ message: `Negotiation is already ${neg.status}.` });
    }

    const isBuyer = neg.buyerId.toString() === req.user._id.toString();
    const isSeller = neg.sellerId.toString() === req.user._id.toString();
    if (!isBuyer && !isSeller) return res.status(403).json({ message: 'Unauthorized.' });

    const senderRole = isBuyer ? 'buyer' : 'seller';
    neg.status = 'rejected';
    neg.history.push({
      round: neg.history.length + 1,
      senderRole,
      senderId: req.user._id,
      proposedPrice: neg.currentOfferPrice,
      quantity: neg.quantity,
      message: req.body.message || 'Negotiation closed without agreement.',
      action: 'reject',
    });
    await neg.save();

    await Quotation.findByIdAndUpdate(neg.quotationId, { status: 'rejected' });

    const recipient = isBuyer ? neg.sellerId : neg.buyerId;
    await createNotification({
      userId: recipient,
      type: 'negotiation_rejected',
      title: `Negotiation Closed (${neg.negotiationCode})`,
      message: `${isBuyer ? 'Buyer' : 'Seller'} declined the proposal for ${neg.productId?.name || 'product'}.`,
      link: `/negotiations?id=${neg._id}`,
    });

    const populated = await populateNegotiation(Negotiation.findById(neg._id));
    return res.json(populated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
