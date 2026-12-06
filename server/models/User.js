import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    mobile: { type: String, required: true, trim: true },
    role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', default: null },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
    archivedReason: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, isActive: 1, createdAt: -1 });

export default mongoose.model('User', userSchema);
