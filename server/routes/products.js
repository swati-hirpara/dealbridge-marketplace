import express from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Business from '../models/Business.js';
import { protect, requireRole } from '../middleware/auth.js';
import { uploadProductImages } from '../middleware/upload.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { q, category, location, unit, minPrice, maxPrice, sort, sellerId } = req.query;
    const filter = { approvalStatus: 'approved' };

    if (category && category !== 'All') filter.category = category;
    if (unit && unit !== 'All') filter.unit = unit;
    if (location) filter.location = new RegExp(location, 'i');
    if (sellerId) filter.sellerId = sellerId;
    if (minPrice || maxPrice) {
      filter.expectedPrice = {};
      if (minPrice) filter.expectedPrice.$gte = Number(minPrice);
      if (maxPrice) filter.expectedPrice.$lte = Number(maxPrice);
    }
    if (q) {
      filter.$or = [
        { name: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { category: new RegExp(q, 'i') },
        { location: new RegExp(q, 'i') },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { expectedPrice: 1 };
    if (sort === 'price_desc') sortObj = { expectedPrice: -1 };
    if (sort === 'popular') sortObj = { views: -1 };

    const products = await Product.find(filter)
      .populate('businessId', 'businessName city state verified ratingAvg ratingCount businessType')
      .populate('sellerId', 'name email')
      .sort(sortObj);

    return res.json(products);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/mine', protect, requireRole('seller', 'admin'), async (req, res) => {
  try {
    const products = await Product.find({ sellerId: req.user._id })
      .populate('businessId', 'businessName verified')
      .sort({ createdAt: -1 });
    return res.json(products);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid product ID.' });
    }
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('businessId')
      .populate('sellerId', 'name email mobile');

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.json(product);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post(
  '/',
  protect,
  requireRole('seller', 'admin'),
  uploadProductImages.array('images', 5),
  async (req, res) => {
    try {
      const {
        name,
        category,
        description,
        availableQuantity,
        minOrderQuantity,
        expectedPrice,
        unit,
        deliveryDays,
        location,
        specifications,
        imageUrls,
      } = req.body;

      if (!name || !category || !description || !expectedPrice || !availableQuantity) {
        return res.status(400).json({ message: 'Please complete all required product fields.' });
      }

      const business = await Business.findById(req.user.businessId);
      if (!business) {
        return res.status(400).json({ message: 'Seller business profile is required.' });
      }

      const uploadedPaths = (req.files || []).map((f) => `/uploads/${f.filename}`);
      let parsedUrls = [];
      if (imageUrls) {
        try {
          parsedUrls = Array.isArray(imageUrls) ? imageUrls : JSON.parse(imageUrls);
        } catch {
          parsedUrls = typeof imageUrls === 'string' ? [imageUrls] : [];
        }
      }
      const images = [...uploadedPaths, ...parsedUrls.filter(Boolean)];

      let parsedSpecs = [];
      if (specifications) {
        try {
          parsedSpecs = typeof specifications === 'string' ? JSON.parse(specifications) : specifications;
        } catch {
          parsedSpecs = [];
        }
      }

      const product = await Product.create({
        sellerId: req.user._id,
        businessId: business._id,
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        images,
        availableQuantity: Number(availableQuantity),
        minOrderQuantity: Number(minOrderQuantity) || 10,
        expectedPrice: Number(expectedPrice),
        unit: unit || 'kg',
        deliveryDays: Number(deliveryDays) || 5,
        location: (location || `${business.city}, ${business.state}`).trim(),
        specifications: parsedSpecs,
        approvalStatus: business.verified ? 'approved' : 'pending',
      });

      const populated = await Product.findById(product._id)
        .populate('businessId', 'businessName city state verified ratingAvg ratingCount')
        .populate('sellerId', 'name email');

      return res.status(201).json(populated);
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  }
);

router.put(
  '/:id',
  protect,
  requireRole('seller', 'admin'),
  uploadProductImages.array('images', 5),
  async (req, res) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ message: 'Product not found.' });
      if (req.user.role !== 'admin' && product.sellerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only update your own products.' });
      }

      const uploadedPaths = (req.files || []).map((f) => `/uploads/${f.filename}`);
      const fields = [
        'name',
        'category',
        'description',
        'availableQuantity',
        'minOrderQuantity',
        'expectedPrice',
        'unit',
        'deliveryDays',
        'location',
      ];
      fields.forEach((key) => {
        if (req.body[key] !== undefined) {
          product[key] = ['availableQuantity', 'minOrderQuantity', 'expectedPrice', 'deliveryDays'].includes(key)
            ? Number(req.body[key])
            : req.body[key];
        }
      });

      if (uploadedPaths.length > 0) {
        product.images = [...product.images, ...uploadedPaths];
      }

      await product.save();
      return res.json(product);
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  }
);

router.delete('/:id', protect, requireRole('seller', 'admin'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    if (req.user.role !== 'admin' && product.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized to delete this product.' });
    }
    await product.deleteOne();
    return res.json({ message: 'Product listing removed.' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
