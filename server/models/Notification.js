import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'rfq_received',
        'quote_submitted',
        'quotation_accepted',
        'counter_offer',
        'negotiation_accepted',
        'negotiation_rejected',
        'order_confirmed',
        'order_status',
        'account_verified',
        'product_status',
        'announcement',
        'platform_update',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: '/' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
