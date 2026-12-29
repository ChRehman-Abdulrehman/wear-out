const mongoose = require('mongoose');

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const categorySchema = new mongoose.Schema(
  {
    seedKey: { type: String, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 100,
      match: [SLUG_PATTERN, 'Slug may only contain lowercase letters, numbers and hyphens'],
    },
    value: { type: String, required: true, trim: true, maxlength: 80 },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    level: { type: Number, enum: [0, 1, 2], default: 0 },
    navGroup: { type: String, enum: ['main', 'accessories'], default: 'main' },
    showInNav: { type: Boolean, default: true },
    order: { type: Number, default: 0, min: 0, max: 100000 },
    isActive: { type: Boolean, default: true },
    isSystem: { type: Boolean, default: false },
    sizeMode: { type: String, enum: ['inherit', 'legacy', 'letter', 'numeric', 'custom'], default: 'inherit' },
    sizes: { type: [String], default: [] },
    tryOnSlot: {
      type: String,
      enum: ['none', 'top', 'bottom', 'full', 'shoes', 'head', 'accessory'],
      default: 'none',
    },
    tryOnLayer: { type: Number, min: 1, max: 3, default: 1 },
    tryOnSecondarySlot: { type: String, enum: ['none', 'bottom'], default: 'none' },
    tryOnAssetUrl: { type: String, default: '', trim: true, maxlength: 500 },
    tryOnBottomAssetUrl: { type: String, default: '', trim: true, maxlength: 500 },
    seoTitle: { type: String, default: '', trim: true, maxlength: 160 },
    seoDescription: { type: String, default: '', trim: true, maxlength: 320 },
    h1: { type: String, default: '', trim: true, maxlength: 160 },
    intro: { type: String, default: '', trim: true, maxlength: 1000 },
    previousSlugs: { type: [String], default: [] },
  },
  { timestamps: true }
);

categorySchema.index({ parent: 1, order: 1, name: 1 });
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ seedKey: 1 }, { unique: true, sparse: true });
categorySchema.index({ level: 1, value: 1 });

module.exports = mongoose.model('Category', categorySchema);
module.exports.SLUG_PATTERN = SLUG_PATTERN;
