import express from 'express';
import User from '../models/User.js';
import Business from '../models/Business.js';
import Product from '../models/Product.js';
import Quotation from '../models/Quotation.js';
import Negotiation from '../models/Negotiation.js';
import Order from '../models/Order.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import Notification from '../models/Notification.js';
import PDFDocument from 'pdfkit';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import WebsiteContent from '../models/WebsiteContent.js';
import SupportTicket from '../models/SupportTicket.js';
import AdminLog from '../models/AdminLog.js';
import PlatformSetting from '../models/PlatformSetting.js';
import { protect, requireRole } from '../middleware/auth.js';
import { createNotification } from '../utils/notify.js';

const router = express.Router();

router.use(protect, requireRole('admin'));

const logAdminAction = async (req, action, affectedModel, affectedRecordId, details = {}) => {
  await AdminLog.create({
    adminId: req.user._id,
    action,
    affectedModel,
    affectedRecordId,
    details,
  });
};

router.get('/stats', async (_req, res) => {
  try {
    const [
      totalUsers,
      totalBusinesses,
      totalBuyers,
      totalSellers,
      verifiedBusinesses,
      pendingBusinesses,
      totalProducts,
      activeProducts,
      pendingProducts,
      completedOrders,
      cancelledOrders,
      totalQuotations,
      totalNegotiations,
      activeNegotiations,
      totalOrders,
      totalCategories,
      orders,
      recentNegotiations,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments(),
      Business.countDocuments(),
      User.countDocuments({ role: 'buyer' }),
      User.countDocuments({ role: 'seller' }),
      Business.countDocuments({ verified: true }),
      Business.countDocuments({ verificationStatus: 'pending' }),
      Product.countDocuments(),
      Product.countDocuments({ approvalStatus: 'approved' }),
      Product.countDocuments({ approvalStatus: 'pending' }),
      Order.countDocuments({ status: 'Delivered' }),
      Order.countDocuments({ status: 'Cancelled' }),
      Quotation.countDocuments(),
      Negotiation.countDocuments(),
      Negotiation.countDocuments({ status: 'active' }),
      Order.countDocuments(),
      Category.countDocuments(),
      Order.find({ status: { $ne: 'Cancelled' } }).select('totalAmount status'),
      Negotiation.find()
        .populate('productId', 'name unit')
        .populate('buyerId', 'name')
        .populate('sellerId', 'name')
        .sort({ updatedAt: -1 })
        .limit(6),
      Order.find()
        .populate('productId', 'name')
        .populate('buyerId', 'name')
        .populate('sellerId', 'name')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    const totalVolume = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    return res.json({
      totalUsers,
      totalBusinesses,
      verifiedBusinesses,
      pendingBusinesses,
      totalBuyers,
      totalSellers,
      totalProducts,
      activeProducts,
      pendingProducts,
      completedOrders,
      cancelledOrders,
      totalQuotations,
      totalNegotiations,
      activeNegotiations,
      totalOrders,
      totalCategories,
      totalVolume,
      recentNegotiations,
      recentOrders,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/users', async (_req, res) => {
  try {
    const users = await User.find()
      .select('-password')
      .populate('businessId', 'businessName city state verified verificationStatus reports')
      .sort({ createdAt: -1 });
    return res.json(users);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/users/:id/toggle', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot suspend admin.' });
    user.isActive = !user.isActive;
    await user.save();
    await logAdminAction(req, user.isActive ? 'user_activated' : 'user_suspended', 'User', user._id, {});
    return res.json(user);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Admin account fields cannot be changed here.' });
    const allowed = {};
    for (const field of ['name', 'email', 'mobile']) {
      if (req.body[field] !== undefined) allowed[field] = req.body[field];
    }
    if (req.body.role !== undefined) {
      if (!['buyer', 'seller'].includes(req.body.role)) {
        return res.status(400).json({ message: 'Only buyer or seller roles can be assigned here.' });
      }
      allowed.role = req.body.role;
    }
    if (allowed.email) allowed.email = String(allowed.email).toLowerCase().trim();
    Object.assign(user, allowed);
    await user.save();
    await logAdminAction(req, 'user_edited', 'User', user._id, { fields: Object.keys(allowed) });
    const safe = await User.findById(user._id).select('-password').populate('businessId');
    return res.json(safe);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot delete an admin account.' });
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Administrators cannot delete their own account.' });
    }
    const dependentCount =
      (await Quotation.countDocuments({ $or: [{ buyerId: user._id }, { sellerId: user._id }] })) +
      (await Negotiation.countDocuments({ $or: [{ buyerId: user._id }, { sellerId: user._id }] })) +
      (await Order.countDocuments({ $or: [{ buyerId: user._id }, { sellerId: user._id }] }));
    if (dependentCount > 0) {
      user.isActive = false;
      user.deletedAt = new Date();
      user.archivedReason = 'Archived after delete request: historical marketplace records are preserved.';
      await user.save();
      await logAdminAction(req, 'user_archived', 'User', user._id, { dependentRecordCount: dependentCount });
      return res.json({ message: 'User safely archived; historical records were preserved.', archived: true });
    }
    if (user.businessId) await Business.deleteOne({ _id: user.businessId });
    await Product.deleteMany({ sellerId: user._id });
    await user.deleteOne();
    await logAdminAction(req, 'user_deleted', 'User', user._id, {});
    return res.json({ message: 'User and unreferenced business/profile records deleted.' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/businesses', async (_req, res) => {
  try {
    const businesses = await Business.find()
      .populate('userId', 'name email mobile role isActive')
      .sort({ createdAt: -1 });
    return res.json(businesses);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/businesses/:id/verify', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid business ID.' });
    }
    const { status, reason } = req.body;
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Invalid verification status.' });
    }
    const business = await Business.findByIdAndUpdate(
      req.params.id,
      {
        verified: status === 'verified',
        verificationStatus: status,
        rejectionReason: status === 'rejected' ? String(reason || '').trim() : '',
      },
      { new: true }
    );
    if (!business) return res.status(404).json({ message: 'Business not found.' });

    await createNotification({
      userId: business.userId,
      type: 'account_verified',
      title: `Business Account ${status === 'verified' ? 'Verified' : 'Updated'}`,
      message:
        status === 'verified'
          ? `${business.businessName} is now a Verified DealBridge Partner.`
          : `Verification status for ${business.businessName} changed to ${status}.`,
      link: '/products',
    });
    await logAdminAction(req, `business_${status}`, 'Business', business._id, { status, reason: reason || '' });

    return res.json(business);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/businesses/:id/clear-reports', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid business ID.' });
    }
    const business = await Business.findByIdAndUpdate(
      req.params.id,
      { $set: { reports: [] } },
      { new: true }
    );
    return res.json(business);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/businesses/:id/suspend', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid business ID.' });
    }
    const { suspended, reason } = req.body;
    const business = await Business.findById(req.params.id);
    if (!business) return res.status(404).json({ message: 'Business not found.' });
    business.isSuspended = suspended !== false;
    business.rejectionReason = business.isSuspended ? String(reason || '').trim() : '';
    await business.save();
    if (business.userId) {
      await User.findByIdAndUpdate(business.userId, { isActive: !business.isSuspended });
      await createNotification({
        userId: business.userId,
        type: 'account_verified',
        title: `Business ${business.isSuspended ? 'Suspended' : 'Activated'}`,
        message: business.isSuspended
          ? `${business.businessName} was suspended${business.rejectionReason ? `: ${business.rejectionReason}` : '.'}`
          : `${business.businessName} is active again.`,
        link: '/products',
      });
    }
    return res.json(business);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/products', async (_req, res) => {
  try {
    const products = await Product.find()
      .populate('businessId', 'businessName city verified')
      .populate('sellerId', 'name email')
      .sort({ createdAt: -1 });
    return res.json(products);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/products/:id/approval', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }
    const { approvalStatus, reason } = req.body;
    if (!['approved', 'rejected', 'pending', 'suspended'].includes(approvalStatus)) {
      return res.status(400).json({ message: 'Invalid approval status.' });
    }
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      {
        approvalStatus,
        rejectionReason: ['rejected', 'suspended'].includes(approvalStatus) ? String(reason || '').trim() : '',
      },
      { new: true }
    );
    if (!product) return res.status(404).json({ message: 'Product not found.' });

    await createNotification({
      userId: product.sellerId,
      type: 'product_status',
      title: `Product Listing ${approvalStatus}`,
      message: `${product.name} has been ${approvalStatus} by DealBridge Admin.`,
      link: '/seller/dashboard',
    });
    await logAdminAction(req, `product_${approvalStatus}`, 'Product', product._id, { approvalStatus, reason: reason || '' });

    return res.json(product);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    const dependentCount =
      (await Quotation.countDocuments({ productId: product._id })) +
      (await Negotiation.countDocuments({ productId: product._id })) +
      (await Order.countDocuments({ productId: product._id }));
    if (dependentCount > 0) {
      return res.status(409).json({ message: 'Product cannot be deleted while RFQs, negotiations, or orders reference it. Suspend it instead.' });
    }
    await product.deleteOne();
    return res.json({ message: 'Product deleted.' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/negotiations', async (_req, res) => {
  try {
    const negotiations = await Negotiation.find()
      .populate('productId', 'name unit')
      .populate({ path: 'buyerId', select: 'name', populate: { path: 'businessId', select: 'businessName' } })
      .populate({ path: 'sellerId', select: 'name', populate: { path: 'businessId', select: 'businessName' } })
      .sort({ updatedAt: -1 });
    return res.json(negotiations);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/orders', async (_req, res) => {
  try {
    const orders = await Order.find()
      .populate('productId', 'name unit')
      .populate({ path: 'buyerId', select: 'name', populate: { path: 'businessId', select: 'businessName' } })
      .populate({ path: 'sellerId', select: 'name', populate: { path: 'businessId', select: 'businessName' } })
      .sort({ createdAt: -1 });
    return res.json(orders);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/rfqs', async (_req, res) => {
  try {
    const rfqs = await Quotation.find()
      .populate({ path: 'buyerId', select: 'name email mobile', populate: { path: 'businessId', select: 'businessName city state' } })
      .populate({ path: 'sellerId', select: 'name email mobile', populate: { path: 'businessId', select: 'businessName city state' } })
      .populate('productId', 'name unit images')
      .sort({ createdAt: -1 });
    return res.json(rfqs);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/reviews', async (_req, res) => {
  try {
    const reviews = await Review.find()
      .populate('buyerId', 'name email')
      .populate('sellerId', 'name email')
      .populate('productId', 'name')
      .sort({ createdAt: -1 });
    return res.json(reviews);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/reviews/:id/moderate', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid review ID.' });
    }
    const { isVisible, reason } = req.body;
    if (typeof isVisible !== 'boolean') {
      return res.status(400).json({ message: 'isVisible must be true or false.' });
    }
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isVisible, moderationReason: isVisible ? '' : String(reason || '').trim() },
      { new: true }
    );
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    await logAdminAction(req, isVisible ? 'review_restored' : 'review_hidden', 'Review', review._id, { isVisible, reason: reason || '' });
    return res.json(review);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/notifications', async (_req, res) => {
  try {
    const notifications = await Notification.find()
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(500);
    return res.json(notifications);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/notifications/announce', async (req, res) => {
  try {
    const { audience = 'all', title, message, link = '/' } = req.body;
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ message: 'Announcement title and message are required.' });
    }
    const filter = audience === 'buyers' ? { role: 'buyer', deletedAt: null }
      : audience === 'sellers' ? { role: 'seller', deletedAt: null }
      : audience === 'all' ? { deletedAt: null }
      : null;
    if (!filter) return res.status(400).json({ message: 'Invalid announcement audience.' });
    const recipients = await User.find(filter).select('_id');
    await Notification.insertMany(recipients.map((recipient) => ({
      userId: recipient._id,
      type: 'announcement',
      title: title.trim(),
      message: message.trim(),
      link,
    })));
    await logAdminAction(req, 'announcement_sent', 'Notification', null, { audience, recipientCount: recipients.length });
    return res.status(201).json({ recipientCount: recipients.length });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/profile', async (req, res) => {
  const safe = await User.findById(req.user._id).select('-password');
  return res.json(safe);
});

router.put('/profile', async (req, res) => {
  try {
    const { name, email, mobile } = req.body;
    const admin = await User.findById(req.user._id);
    if (!admin) return res.status(404).json({ message: 'Admin account not found.' });
    if (name !== undefined) admin.name = String(name).trim();
    if (email !== undefined) admin.email = String(email).toLowerCase().trim();
    if (mobile !== undefined) admin.mobile = String(mobile).trim();
    await admin.save();
    await logAdminAction(req, 'admin_profile_edited', 'User', admin._id, {});
    return res.json(await User.findById(admin._id).select('-password'));
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/profile/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ message: 'Current password and a new password of at least 8 characters are required.' });
    }
    const admin = await User.findById(req.user._id);
    if (!admin || !(await bcrypt.compare(currentPassword, admin.password))) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();
    await logAdminAction(req, 'admin_password_changed', 'User', admin._id, {});
    return res.json({ message: 'Password changed securely.' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/logs', async (req, res) => {
  try {
    const filter = {};
    if (req.query.action) filter.action = new RegExp(req.query.action, 'i');
    if (req.query.model) filter.affectedModel = req.query.model;
    const logs = await AdminLog.find(filter)
      .populate('adminId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(500);
    return res.json(logs);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/content', async (_req, res) => {
  try {
    const content = await WebsiteContent.find().sort({ type: 1, sortOrder: 1, createdAt: -1 });
    return res.json(content);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/content/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const allowedTypes = ['banner', 'featured_product', 'featured_supplier', 'featured_category', 'announcement', 'about', 'contact', 'faq', 'footer', 'promotion'];
    if (req.body.type && !allowedTypes.includes(req.body.type)) {
      return res.status(400).json({ message: 'Invalid website content type.' });
    }
    const content = await WebsiteContent.findOneAndUpdate(
      { key },
      { $set: { ...req.body, key } },
      { new: true, upsert: true, runValidators: true }
    );
    await logAdminAction(req, 'website_content_changed', 'WebsiteContent', content._id, { key });
    return res.json(content);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/content/:key', async (req, res) => {
  try {
    const content = await WebsiteContent.findOneAndDelete({ key: req.params.key });
    if (!content) return res.status(404).json({ message: 'Website content not found.' });
    await logAdminAction(req, 'website_content_deleted', 'WebsiteContent', content._id, { key: req.params.key });
    return res.json({ message: 'Website content removed.' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/settings', async (_req, res) => {
  try {
    const settings = await PlatformSetting.find().sort({ key: 1 });
    return res.json(settings);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/settings', async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ message: 'Settings object is required.' });
    }
    const allowedKeys = ['platformName', 'supportEmail', 'supportPhone', 'contactAddress', 'timezone', 'currency', 'maintenanceMode'];
    for (const key of Object.keys(req.body)) {
      if (!allowedKeys.includes(key)) continue;
      await PlatformSetting.findOneAndUpdate(
        { key },
        { key, value: req.body[key] },
        { upsert: true, new: true }
      );
    }
    await logAdminAction(req, 'system_settings_changed', 'PlatformSetting', null, { keys: Object.keys(req.body) });
    return res.json(await PlatformSetting.find().sort({ key: 1 }));
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/analytics', async (req, res) => {
  try {
    const from = req.query.from ? new Date(req.query.from) : new Date('1970-01-01');
    const to = req.query.to ? new Date(req.query.to) : new Date();
    const match = { createdAt: { $gte: from, $lte: to } };
    const [monthlyUsers, monthlyRfqs, monthlyOrders, quotationStatuses, negotiationStatuses, topProducts, topSellers] =
      await Promise.all([
        User.aggregate([{ $match: match }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, role: '$role' }, count: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
        Quotation.aggregate([{ $match: match }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
        Order.aggregate([{ $match: match }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' }, status: '$status' }, count: { $sum: 1 }, orderValue: { $sum: '$totalAmount' } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
        Quotation.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
        Negotiation.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
        Order.aggregate([{ $match: { ...match, status: { $ne: 'Cancelled' } } }, { $group: { _id: '$productId', quantity: { $sum: '$quantity' }, orderValue: { $sum: '$totalAmount' }, count: { $sum: 1 } } }, { $sort: { orderValue: -1 } }, { $limit: 10 }]),
        Order.aggregate([{ $match: { ...match, status: { $ne: 'Cancelled' } } }, { $group: { _id: '$sellerId', orderValue: { $sum: '$totalAmount' }, count: { $sum: 1 } } }, { $sort: { orderValue: -1 } }, { $limit: 10 }]),
      ]);
    const [topProductRecords, topSellerRecords] = await Promise.all([
      Product.populate(topProducts, { path: '_id', select: 'name unit' }),
      User.populate(topSellers, { path: '_id', select: 'name businessId', populate: { path: 'businessId', select: 'businessName' } }),
    ]);
    return res.json({
      monthlyUsers,
      monthlyRfqs,
      monthlyOrders,
      quotationStatuses,
      negotiationStatuses,
      topProducts: topProductRecords,
      topSellers: topSellerRecords,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/reports/export', async (req, res) => {
  try {
    const { category = 'orders', format = 'csv', from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.createdAt = { $gte: new Date(from) };
    if (to) dateFilter.createdAt = { ...(dateFilter.createdAt || {}), $lte: new Date(to) };
    let records = [];
    let headers = [];
    const title = `${category.charAt(0).toUpperCase()}${category.slice(1)} Report`;

    if (category === 'users') {
      records = await User.find(dateFilter).select('-password').populate('businessId', 'businessName').lean();
      headers = ['name', 'email', 'mobile', 'role', 'isActive', 'businessName', 'createdAt'];
    } else if (category === 'businesses') {
      records = await Business.find(dateFilter).populate('userId', 'name email').lean();
      headers = ['businessName', 'ownerName', 'businessType', 'city', 'state', 'gstNumber', 'verificationStatus', 'createdAt'];
    } else if (category === 'products') {
      records = await Product.find(dateFilter).populate('sellerId', 'name').populate('businessId', 'businessName').lean();
      headers = ['name', 'category', 'seller', 'business', 'expectedPrice', 'unit', 'availableQuantity', 'approvalStatus', 'createdAt'];
    } else if (category === 'rfqs' || category === 'quotations') {
      records = await Quotation.find(dateFilter).populate('buyerId', 'name').populate('sellerId', 'name').populate('productId', 'name').lean();
      headers = ['rfqCode', 'buyer', 'seller', 'product', 'requestedQuantity', 'buyerExpectedPrice', 'sellerQuotedPrice', 'status', 'createdAt'];
    } else if (category === 'negotiations') {
      records = await Negotiation.find(dateFilter).populate('buyerId', 'name').populate('sellerId', 'name').populate('productId', 'name').lean();
      headers = ['negotiationCode', 'buyer', 'seller', 'product', 'initialPrice', 'currentOfferPrice', 'finalPrice', 'status', 'createdAt'];
    } else if (category === 'reviews') {
      records = await Review.find(dateFilter).populate('buyerId', 'name').populate('sellerId', 'name').populate('productId', 'name').lean();
      headers = ['buyer', 'seller', 'product', 'qualityRating', 'communicationRating', 'deliveryRating', 'overallRating', 'comment', 'createdAt'];
    } else if (category === 'analytics') {
      const [monthlyUsers, monthlyRfqs, monthlyOrders] = await Promise.all([
        User.aggregate([{ $match: dateFilter }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
        Quotation.aggregate([{ $match: dateFilter }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
        Order.aggregate([{ $match: dateFilter }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 }, orderValue: { $sum: '$totalAmount' } } }, { $sort: { '_id.year': 1, '_id.month': 1 } }]),
      ]);
      records = monthlyUsers.map((row) => ({
        period: `${row._id.year}-${String(row._id.month).padStart(2, '0')}`,
        users: row.count,
        rfqs: monthlyRfqs.find((item) => item._id.year === row._id.year && item._id.month === row._id.month)?.count || 0,
        orders: monthlyOrders.find((item) => item._id.year === row._id.year && item._id.month === row._id.month)?.count || 0,
        orderValue: monthlyOrders.find((item) => item._id.year === row._id.year && item._id.month === row._id.month)?.orderValue || 0,
      }));
      headers = ['period', 'users', 'rfqs', 'orders', 'orderValue'];
    } else {
      records = await Order.find(dateFilter).populate('buyerId', 'name').populate('sellerId', 'name').populate('productId', 'name').lean();
      headers = ['orderNumber', 'buyer', 'seller', 'product', 'quantity', 'unit', 'finalPrice', 'totalAmount', 'status', 'createdAt'];
    }

    const getRow = (record) => ({
      ...record,
      buyer: record.buyerId?.name || '',
      seller: record.sellerId?.name || '',
      product: record.productId?.name || '',
      business: record.businessId?.businessName || '',
      businessName: record.businessId?.businessName || '',
    });

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'portrait' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="dealbridge-${category}-${new Date().toISOString().slice(0, 10)}.pdf"`);
      doc.pipe(res);
      doc.fontSize(18).text(title, { align: 'center' });
      doc.moveDown(0.3);
      doc.fontSize(9).text(`Generated: ${new Date().toISOString()}`);
      doc.text(`Date range: ${from || 'Beginning'} to ${to || 'Now'}`);
      doc.moveDown();
      records.forEach((record, index) => {
        const row = getRow(record);
        doc.fontSize(10).text(`${index + 1}.`, { continued: true });
        headers.forEach((key) => {
          const value = row[key];
          doc.fontSize(9).text(`  ${key}: ${value ?? ''}`);
        });
        doc.moveDown(0.35);
      });
      if (records.length === 0) doc.fontSize(11).text('No records found for the selected date range.');
      doc.end();
      return;
    }

    const rows = records.map((record) => {
      const row = getRow(record);
      return headers.map((key) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const extension = format === 'xlsx' ? 'xls' : 'csv';
    res.setHeader('Content-Type', format === 'xlsx' ? 'application/vnd.ms-excel;charset=utf-8' : 'text/csv;charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="dealbridge-${category}-${new Date().toISOString().slice(0, 10)}.${extension}"`);
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
