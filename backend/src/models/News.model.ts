// ============================================================
// News / Promotions Model
// ============================================================

import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { NEWS_STATUS, NEWS_CATEGORY } from '../constants';

export interface INewsDocument extends Document {
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  category: string;
  status: string;
  featuredImage?: string;
  featuredImagePublicId?: string;
  tags?: string[];
  publishedAt?: Date;
  author: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const newsSchema = new Schema<INewsDocument>(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    content: { type: String, required: [true, 'Content is required'] },
    excerpt: { type: String, trim: true, maxlength: 500 },
    category: { type: String, enum: Object.values(NEWS_CATEGORY), required: [true, 'Category is required'] },
    status: { type: String, enum: Object.values(NEWS_STATUS), default: NEWS_STATUS.DRAFT },
    featuredImage: { type: String },
    featuredImagePublicId: { type: String, select: false },
    tags: { type: [String], default: [] },
    publishedAt: { type: Date },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: [true, 'Author is required'] },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.featuredImagePublicId;
        return ret;
      },
    },
  },
);

// slug já tem índice via unique: true na definição do campo
newsSchema.index({ status: 1, publishedAt: -1 });
newsSchema.index({ category: 1 });
newsSchema.index({ title: 'text', content: 'text', tags: 'text' });

const News: Model<INewsDocument> = mongoose.model<INewsDocument>('News', newsSchema);
export default News;
