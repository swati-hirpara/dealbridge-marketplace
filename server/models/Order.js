import mongoose from 'mongoose';

const timelineSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      required: true,
    },
    note: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation' },
    negotiationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Negotiation' },
    finalPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, default: 'kg' },
    totalAmount: { type: Number, required: true, min: 0 },
    deliveryAddress: { type: String, required: true, trim: true },
    expectedDeliveryDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending',
    },
    timeline: [timelineSchema],
    isReviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ buyerId: 1, status: 1, createdAt: -1 });
orderSchema.index({ sellerId: 1, status: 1, createdAt: -1 });
orderSchema.index({ quotationId: 1 }, { unique: true, sparse: true });
orderSchema.index({ negotiationId: 1 }, { unique: true, sparse: true });

export default mongoose.model('Order', orderSchema);
