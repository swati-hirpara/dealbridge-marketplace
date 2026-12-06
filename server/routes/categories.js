import express from 'express';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import mongoose from 'mongoose';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    return res.json(categories);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, requireRole('admin'), async (req, res) => {
  try {
    const { name, description, icon } = req.body;
    if (!name) return res.status(400).json({ message: 'Category name is required.' });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const cat = await Category.create({ name: name.trim(), slug, description, icon: icon || 'Layers' });
    return res.status(201).json(cat);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/:id', protect, requireRole('admin'), async (req, res) => {
  try {
    const { name, description, icon, isActive } = req.body;
    const update = { description, icon, isActive };
    if (name) {
      update.name = name.trim();
      update.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    const cat = await Category.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!cat) return res.status(404).json({ message: 'Category not found.' });
    return res.json(cat);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', protect, requireRole('admin'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid category ID.' });
    }
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    const productCount = await Product.countDocuments({ category: category.name });
    if (productCount > 0) {
      return res.status(409).json({ message: 'Category cannot be deleted while products are assigned to it.' });
    }
    await category.deleteOne();
    return res.json({ message: 'Category deleted.' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
