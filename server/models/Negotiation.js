import mongoose from 'mongoose';

const roundSchema = new mongoose.Schema(
  {
    round: { type: Number, required: true },
    senderRole: { type: String, enum: ['buyer', 'seller'], required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    proposedPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    message: { type: String, default: '', trim: true },
    action: {
      type: String,
      enum: ['initial', 'offer', 'counter', 'accept', 'reject'],
      required: true,
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const negotiationSchema = new mongoose.Schema(
  {
    negotiationCode: { type: String, required: true, unique: true },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', required: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    initialPrice: { type: Number, required: true, min: 0 },
    currentOfferPrice: { type: Number, required: true, min: 0 },
    currentProposer: { type: String, enum: ['buyer', 'seller'], required: true },
    finalPrice: { type: Number, default: null },
    status: {
      type: String,
      enum: ['active', 'accepted', 'rejected', 'converted'],
      default: 'active',
    },
    history: [roundSchema],
  },
  { timestamps: true }
);

negotiationSchema.index({ buyerId: 1, status: 1, updatedAt: -1 });
negotiationSchema.index({ sellerId: 1, status: 1, updatedAt: -1 });
negotiationSchema.index({ quotationId: 1 }, { unique: true });

export default mongoose.model('Negotiation', negotiationSchema);
