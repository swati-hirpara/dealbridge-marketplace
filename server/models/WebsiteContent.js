import mongoose from 'mongoose';

const websiteContentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    type: {
      type: String,
      enum: ['banner', 'featured_product', 'featured_supplier', 'featured_category', 'announcement', 'about', 'contact', 'faq', 'footer', 'promotion'],
      required: true,
    },
    title: { type: String, default: '', trim: true },
    subtitle: { type: String, default: '', trim: true },
    content: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '', trim: true },
    linkUrl: { type: String, default: '', trim: true },
    referenceId: { type: mongoose.Schema.Types.ObjectId, default: null },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

websiteContentSchema.index({ type: 1, active: 1, sortOrder: 1 });

export default mongoose.model('WebsiteContent', websiteContentSchema);
