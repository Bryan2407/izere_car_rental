// ============================================================
// Vehicle Model
// Note: The DB field is "model" but the TS interface uses
// "vehicleModel" to avoid conflict with Document.model().
// The schema maps the DB key correctly.
// ============================================================

import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import {
  VEHICLE_STATUS,
  RENTAL_TYPE,
  TRANSMISSION_TYPE,
  FUEL_TYPE,
} from '../constants';
import { IVehicleImage } from '../interfaces';

export interface IVehicleDocument extends Document {
  brand: string;
  vehicleModel: string;
  year: number;
  dailyPrice: number;
  transmission: string;
  fuelType: string;
  seats: number;
  doors: number;
  images: IVehicleImage[];
  description?: string;
  rentalType: string;
  status: string;
  plateNumber: string;
  color?: string;
  mileage?: number;
  category?: string;
  categoryId?: Types.ObjectId;
  consumption?: string;
  luggage?: number;
  airConditioning?: boolean;
  features?: string[];
  isActive: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleImageSchema = new Schema<IVehicleImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false },
);

const vehicleSchema = new Schema<IVehicleDocument>(
  {
    brand: { type: String, required: [true, 'Brand is required'], trim: true },
    // stored as "model" in MongoDB, accessed as "vehicleModel" in TypeScript
    vehicleModel: { type: String, required: [true, 'Model is required'], trim: true },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [2000, 'Year must be 2000 or later'],
      max: [new Date().getFullYear() + 1, 'Year cannot be in the future'],
    },
    dailyPrice: { type: Number, required: [true, 'Daily price is required'], min: 0 },
    transmission: { type: String, enum: Object.values(TRANSMISSION_TYPE), required: true },
    fuelType: { type: String, enum: Object.values(FUEL_TYPE), required: true },
    seats: { type: Number, required: true, min: 1, max: 20 },
    doors: { type: Number, required: true, min: 1, max: 8 },
    images: { type: [vehicleImageSchema], default: [] },
    description: { type: String, trim: true, maxlength: 2000 },
    rentalType: { type: String, enum: Object.values(RENTAL_TYPE), required: true },
    status: { type: String, enum: Object.values(VEHICLE_STATUS), default: VEHICLE_STATUS.AVAILABLE },
    plateNumber: { type: String, required: [true, 'Plate number is required'], unique: true, uppercase: true, trim: true },
    color: { type: String, trim: true },
    mileage: { type: Number, min: 0 },
    // New fields for the public catalog detail view
    category: { type: String, trim: true },           // e.g. "Compact SUV", "Sedan"
    // Keeps the category selection linked to its own name and description record.
    // The category text remains for backwards compatibility with existing vehicles.
    categoryId: { type: Schema.Types.ObjectId, ref: 'VehicleCategory' },
    consumption: { type: String, trim: true },        // e.g. "8.5 L / 100 km"
    luggage: { type: Number, min: 0, default: 0 },   // luggage capacity
    airConditioning: { type: Boolean, default: true },
    features: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    // Map JS field name "vehicleModel" to DB key "model"
    statics: {},
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        // Expose as "model" in API responses for frontend compatibility
        ret.model = ret.vehicleModel;
        delete ret.vehicleModel;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

vehicleSchema.index({ status: 1, isActive: 1 });
vehicleSchema.index({ rentalType: 1 });
vehicleSchema.index({ dailyPrice: 1 });
vehicleSchema.index({ brand: 'text', vehicleModel: 'text', description: 'text' });

vehicleSchema.virtual('primaryImage').get(function (this: IVehicleDocument) {
  const primary = this.images.find((img) => img.isPrimary);
  return primary?.url ?? this.images[0]?.url ?? null;
});

vehicleSchema.virtual('displayName').get(function (this: IVehicleDocument) {
  return `${this.year} ${this.brand} ${this.vehicleModel}`;
});

const Vehicle: Model<IVehicleDocument> = mongoose.model<IVehicleDocument>('Vehicle', vehicleSchema);
export default Vehicle;
