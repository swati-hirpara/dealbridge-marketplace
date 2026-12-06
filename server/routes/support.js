import express from 'express';
import mongoose from 'mongoose';
import SupportTicket from '../models/SupportTicket.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, async (req, res) => {
  try {
    const { subject, category, message, priority } = req.body;
    if (!subject?.trim() || !message?.trim()) {
      return res.status(400).json({ message: 'Subject and message are required.' });
    }
    const ticket = await SupportTicket.create({
      userId: req.user._id,
      subject: subject.trim(),
      category: ['support', 'complaint', 'billing', 'other'].includes(category) ? category : 'support',
      priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
      message: message.trim(),
    });
    return res.status(201).json(ticket);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/mine', protect, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json(tickets);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/admin', protect, requireRole('admin'), async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.q) {
      const term = new RegExp(req.query.q, 'i');
      filter.$or = [{ subject: term }, { message: term }, { adminResponse: term }];
    }
    const tickets = await SupportTicket.find(filter)
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 });
    return res.json(tickets);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/admin/:id', protect, requireRole('admin'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid support ticket ID.' });
    }
    const { status, priority, adminResponse } = req.body;
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Support ticket not found.' });
    if (status) {
      if (!['open', 'in_review', 'resolved', 'closed'].includes(status)) {
        return res.status(400).json({ message: 'Invalid ticket status.' });
      }
      ticket.status = status;
      ticket.resolvedAt = ['resolved', 'closed'].includes(status) ? new Date() : null;
    }
    if (priority) {
      if (!['low', 'medium', 'high'].includes(priority)) {
        return res.status(400).json({ message: 'Invalid ticket priority.' });
      }
      ticket.priority = priority;
    }
    if (adminResponse !== undefined) ticket.adminResponse = String(adminResponse).trim();
    await ticket.save();
    return res.json(ticket);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
