import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const businessSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    businessName: { type: String, required: true, trim: true },
    ownerName: { type: String, required: true, trim: true },
    businessType: {
      type: String,
      enum: ['Manufacturer', 'Wholesaler', 'Distributor', 'Retailer', 'Industrial Buyer'],
      default: 'Manufacturer',
    },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, default: 'Gujarat', trim: true },
    gstNumber: { type: String, trim: true, default: '' },
    description: { type: String, default: '', trim: true },
    productFocus: [{ type: String, trim: true }],
    establishedYear: { type: Number, default: 2018 },
    verified: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    rejectionReason: { type: String, default: '', trim: true },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    reports: [reportSchema],
    ratingAvg: { type: Number, default: 0 },
    qualityAvg: { type: Number, default: 0 },
    communicationAvg: { type: Number, default: 0 },
    deliveryAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

businessSchema.index({ verificationStatus: 1, verified: 1, createdAt: -1 });

export default mongoose.model('Business', businessSchema);
