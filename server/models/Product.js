import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    images: [{ type: String }],
    availableQuantity: { type: Number, required: true, min: 0 },
    minOrderQuantity: { type: Number, required: true, min: 1, default: 10 },
    expectedPrice: { type: Number, required: true, min: 0 },
    unit: {
      type: String,
      enum: ['kg', 'ton', 'piece', 'meter', 'litre', 'box'],
      default: 'kg',
    },
    deliveryDays: { type: Number, default: 5, min: 1 },
    location: { type: String, required: true, trim: true },
    specifications: [
      {
        key: { type: String, trim: true },
        value: { type: String, trim: true },
        _id: false,
      },
    ],
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'approved',
    },
    rejectionReason: { type: String, default: '', trim: true },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ sellerId: 1, approvalStatus: 1, createdAt: -1 });
productSchema.index({ approvalStatus: 1, category: 1, location: 1 });

export default mongoose.model('Product', productSchema);
