// ============================================================
// SaleCategory Model
// Categories for cars listed for sale (distinct from rental categories)
// ============================================================

import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ISaleCategoryDocument extends Document {
  name: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const saleCategorySchema = new Schema<ISaleCategoryDocument>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
      maxlength: 50,
    },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

const SaleCategory: Model<ISaleCategoryDocument> =
  mongoose.model<ISaleCategoryDocument>('SaleCategory', saleCategorySchema);

export default SaleCategory;
