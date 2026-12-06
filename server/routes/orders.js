import express from 'express';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Negotiation from '../models/Negotiation.js';
import Quotation from '../models/Quotation.js';
import Product from '../models/Product.js';
import Business from '../models/Business.js';
import { protect, requireRole } from '../middleware/auth.js';
import { createNotification, generateCode } from '../utils/notify.js';
import { calculateOrderAmount, getNextOrderStatus } from '../utils/order.js';

const router = express.Router();

const populateOrder = (q) =>
  q
    .populate('productId', 'name category unit images location')
    .populate({
      path: 'buyerId',
      select: 'name email mobile businessId',
      populate: { path: 'businessId', select: 'businessName city state gstNumber address' },
    })
    .populate({
      path: 'sellerId',
      select: 'name email mobile businessId',
      populate: { path: 'businessId', select: 'businessName city state gstNumber address verified' },
    });

router.post('/', protect, requireRole('buyer'), async (req, res) => {
  try {
    const { negotiationId, quotationId, deliveryAddress } = req.body;
    let linkedNegotiationId = negotiationId || null;
    let linkedQuotationId = quotationId || null;

    const duplicateFilter = negotiationId
      ? { negotiationId }
      : quotationId
        ? { quotationId }
        : null;
    if (duplicateFilter) {
      const existingOrder = await Order.findOne(duplicateFilter);
      if (existingOrder) {
        return res.status(409).json({
          message: 'An order already exists for this accepted quotation.',
          order: existingOrder,
        });
      }
    }

    let buyerId = req.user._id;
    let sellerId;
    let productId;
    let finalPrice;
    let quantity;
    let unit = 'kg';
    let expectedDeliveryDate = new Date(Date.now() + 7 * 86400000);

    if (negotiationId) {
      const neg = await Negotiation.findById(negotiationId).populate('productId').populate('quotationId');
      if (!neg) return res.status(404).json({ message: 'Negotiation record not found.' });
      if (neg.buyerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only the buyer can place this order.' });
      }
      if (neg.status !== 'accepted') {
        return res.status(400).json({ message: 'Negotiation must be accepted before placing an order.' });
      }

      sellerId = neg.sellerId;
      productId = neg.productId._id;
      finalPrice = neg.finalPrice;
      quantity = neg.quantity;
      unit = neg.productId.unit;
      if (neg.quotationId?.requiredDate) {
        expectedDeliveryDate = neg.quotationId.requiredDate;
      }

      linkedQuotationId = neg.quotationId?._id || linkedQuotationId;
    } else if (quotationId) {
      const quote = await Quotation.findById(quotationId).populate('productId');
      if (!quote) return res.status(404).json({ message: 'Quotation not found.' });
      if (quote.buyerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only the buyer can place this order.' });
      }

      const linkedNegotiation = await Negotiation.findOne({ quotationId: quote._id }).populate('productId');
      if (linkedNegotiation) {
        if (linkedNegotiation.status !== 'accepted') {
          return res.status(400).json({
            message: 'This RFQ has an active negotiation. Accept the final offer in Negotiations before placing an order.',
          });
        }
        linkedNegotiationId = linkedNegotiation._id;
        sellerId = linkedNegotiation.sellerId;
        productId = linkedNegotiation.productId._id;
        finalPrice = linkedNegotiation.finalPrice;
        quantity = linkedNegotiation.quantity;
        unit = linkedNegotiation.productId.unit;
        expectedDeliveryDate = quote.requiredDate || expectedDeliveryDate;
      } else {
        if (!['quoted', 'accepted'].includes(quote.status)) {
          return res.status(400).json({
            message: `Quotation must be quoted or accepted to place an order (current status: ${quote.status}).`,
          });
        }
        sellerId = quote.sellerId;
        productId = quote.productId._id;
        finalPrice = quote.sellerQuotedPrice || quote.buyerExpectedPrice;
        quantity = quote.requestedQuantity;
        unit = quote.productId.unit;
        expectedDeliveryDate = quote.requiredDate || expectedDeliveryDate;
      }

      linkedQuotationId = quote._id;
    } else {
      return res.status(400).json({ message: 'Negotiation ID or Quotation ID is required.' });
    }

    const buyerBusiness = req.user.businessId ? await Business.findById(req.user.businessId) : null;
    const resolvedAddress =
      deliveryAddress?.trim() ||
      (buyerBusiness ? `${buyerBusiness.address}, ${buyerBusiness.city}, ${buyerBusiness.state}` : 'Registered Business Address');

    const order = await Order.create({
      orderNumber: generateCode('DB-ORD'),
      buyerId,
      sellerId,
      productId,
      ...(linkedQuotationId ? { quotationId: linkedQuotationId } : {}),
      ...(linkedNegotiationId ? { negotiationId: linkedNegotiationId } : {}),
      finalPrice,
      quantity,
      unit,
      totalAmount: calculateOrderAmount(finalPrice, quantity),
      deliveryAddress: resolvedAddress,
      expectedDeliveryDate,
      status: 'Pending',
      timeline: [{ status: 'Pending', note: 'Bulk order placed on DealBridge after price agreement.' }],
    });

    if (linkedNegotiationId) {
      await Negotiation.findByIdAndUpdate(linkedNegotiationId, { status: 'converted' });
    }
    if (linkedQuotationId) {
      await Quotation.findByIdAndUpdate(linkedQuotationId, { status: 'converted' });
    }

    const prod = await Product.findById(productId);
    if (prod) {
      prod.availableQuantity = Math.max(0, prod.availableQuantity - quantity);
      await prod.save();
    }

    await createNotification({
      userId: sellerId,
      type: 'order_confirmed',
      title: `New Bulk Order ${order.orderNumber}`,
      message: `Order placed for ${quantity} ${unit} at ₹${finalPrice}/${unit} (Total ₹${order.totalAmount.toLocaleString('en-IN')}).`,
      link: '/orders',
    });

    const populated = await populateOrder(Order.findById(order._id));
    return res.status(201).json(populated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/buyer', protect, async (req, res) => {
  try {
    const orders = await populateOrder(Order.find({ buyerId: req.user._id }).sort({ createdAt: -1 }));
    return res.json(orders);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/seller', protect, async (req, res) => {
  try {
    const orders = await populateOrder(Order.find({ sellerId: req.user._id }).sort({ createdAt: -1 }));
    return res.json(orders);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/:id/status', protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID.' });
    }
    const { status, note } = req.body;
    const validStatuses = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const order = await Order.findById(req.params.id).populate('productId', 'name');
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const isSeller = order.sellerId.toString() === req.user._id.toString();
    const isBuyer = order.buyerId.toString() === req.user._id.toString();
    if (!isSeller && !(isBuyer && status === 'Cancelled' && order.status === 'Pending') && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the fulfilling seller can update order progression.' });
    }
    if (req.user.role !== 'admin' && isBuyer && status !== 'Cancelled') {
      return res.status(403).json({ message: 'Buyers may only cancel a pending order.' });
    }

    const resolvedStatus = getNextOrderStatus(order.status, status);
    if (!resolvedStatus) {
      return res.status(400).json({ message: 'Invalid order status transition.' });
    }
    if (status === 'Cancelled' && ['Shipped', 'Delivered'].includes(order.status)) {
      return res.status(400).json({ message: 'A shipped or delivered order cannot be cancelled.' });
    }

    order.status = status;
    order.timeline.push({
      status,
      note: note || `Order status updated to ${status}.`,
    });
    await order.save();

    const notifyTarget = isSeller ? order.buyerId : order.sellerId;
    await createNotification({
      userId: notifyTarget,
      type: 'order_status',
      title: `Order ${order.orderNumber}: ${status}`,
      message: `${order.productId?.name || 'Order'} is now ${status}.`,
      link: '/orders',
    });

    const populated = await populateOrder(Order.findById(order._id));
    return res.json(populated);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
