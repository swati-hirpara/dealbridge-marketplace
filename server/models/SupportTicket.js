import mongoose from 'mongoose';

const supportTicketSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: String, required: true, trim: true },
    category: { type: String, enum: ['support', 'complaint', 'billing', 'other'], default: 'support' },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ['open', 'in_review', 'resolved', 'closed'], default: 'open' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    adminResponse: { type: String, default: '', trim: true },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

supportTicketSchema.index({ status: 1, priority: 1, createdAt: -1 });
supportTicketSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('SupportTicket', supportTicketSchema);
