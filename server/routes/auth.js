import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Business from '../models/Business.js';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'dealbridge_b2b_super_secret_key_2026',
    { expiresIn: '7d' }
  );

router.post('/register', async (req, res) => {
  try {
    const {
      businessName,
      ownerName,
      email,
      mobile,
      address,
      city,
      state,
      businessType,
      gstNumber,
      description,
      password,
      role,
    } = req.body;

    if (!businessName || !ownerName || !email || !mobile || !address || !password) {
      return res.status(400).json({ message: 'Please fill in all required registration fields.' });
    }

    const chosenRole = role === 'seller' ? 'seller' : 'buyer';
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: ownerName.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      mobile: mobile.trim(),
      role: chosenRole,
    });

    const business = await Business.create({
      userId: user._id,
      businessName: businessName.trim(),
      ownerName: ownerName.trim(),
      businessType: businessType || (chosenRole === 'seller' ? 'Manufacturer' : 'Industrial Buyer'),
      address: address.trim(),
      city: (city || 'Bhavnagar').trim(),
      state: (state || 'Gujarat').trim(),
      gstNumber: (gstNumber || '').trim().toUpperCase(),
      description: (description || '').trim(),
      verified: false,
      verificationStatus: 'pending',
    });

    user.businessId = business._id;
    await user.save();

    await Notification.create({
      userId: user._id,
      type: 'account_verified',
      title: 'Welcome to DealBridge',
      message: `Your ${chosenRole} business profile for ${business.businessName} is live. Admin verification is queued.`,
      link: chosenRole === 'seller' ? '/seller/dashboard' : '/buyer/dashboard',
    });

    const token = signToken(user);
    const safeUser = user.toObject();
    delete safeUser.password;

    return res.status(201).json({
      token,
      user: safeUser,
      business,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Registration failed.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'This account is suspended. Contact platform admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const business = user.businessId ? await Business.findById(user.businessId) : null;
    const token = signToken(user);
    const safeUser = user.toObject();
    delete safeUser.password;

    return res.json({ token, user: safeUser, business });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Login failed.' });
  }
});

router.get('/me', protect, async (req, res) => {
  try {
    const business = req.user.businessId ? await Business.findById(req.user.businessId) : null;
    const unreadNotifications = await Notification.countDocuments({
      userId: req.user._id,
      isRead: false,
    });
    return res.json({ user: req.user, business, unreadNotifications });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
