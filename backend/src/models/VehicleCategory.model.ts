// ============================================================
// Vehicle Category Model
// ============================================================

import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IVehicleCategoryDocument extends Document {
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleCategorySchema = new Schema<IVehicleCategoryDocument>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: 50,
    },
    description: {
      type: String,
      required: [true, 'Category description is required'],
      trim: true,
      maxlength: 500,
    },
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

// Category names are unique regardless of capitalization (for example, SUV and suv).
vehicleCategorySchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

const VehicleCategory: Model<IVehicleCategoryDocument> = mongoose.model<IVehicleCategoryDocument>(
  'VehicleCategory',
  vehicleCategorySchema,
);

export default VehicleCategory;
