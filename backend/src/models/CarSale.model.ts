// ============================================================
// CarSale Model
// Vehicles listed for sale — completely separate from rental vehicles.
// Rental vehicles must NEVER appear in sales queries and vice versa.
// ============================================================

import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { SALE_STATUS, TRANSMISSION_TYPE, FUEL_TYPE } from '../constants';
import { IVehicleImage } from '../interfaces';

export interface ICarSaleDocument extends Document {
  brand: string;
  vehicleModel: string;
  year: number;
  price: number;               // sale price in RWF
  mileage?: number;            // km
  transmission: string;
  fuelType: string;
  engine?: string;             // e.g. "2.0L 4-cyl"
  color?: string;
  seats?: number;
  doors?: number;
  category?: string;           // denormalized name
  categoryId?: Types.ObjectId; // ref to SaleCategory
  location: string;            // e.g. "Kigali"
  description?: string;
  images: IVehicleImage[];
  status: string;              // available | sold | reserved | unavailable
  featured: boolean;
  listingType: 'sale';         // discriminator — always "sale"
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

const carSaleSchema = new Schema<ICarSaleDocument>(
  {
    brand: { type: String, required: [true, 'Brand is required'], trim: true },
    vehicleModel: { type: String, required: [true, 'Model is required'], trim: true },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1990, 'Year must be 1990 or later'],
      max: [new Date().getFullYear() + 1, 'Year cannot be in the future'],
    },
    price: { type: Number, required: [true, 'Price is required'], min: 0 },
    mileage: { type: Number, min: 0 },
    transmission: { type: String, enum: Object.values(TRANSMISSION_TYPE), required: true },
    fuelType: { type: String, enum: Object.values(FUEL_TYPE), required: true },
    engine: { type: String, trim: true },
    color: { type: String, trim: true },
    seats: { type: Number, min: 1, max: 20 },
    doors: { type: Number, min: 1, max: 8 },
    category: { type: String, trim: true },
    categoryId: { type: Schema.Types.ObjectId, ref: 'SaleCategory' },
    location: { type: String, required: [true, 'Location is required'], trim: true },
    description: { type: String, trim: true, maxlength: 3000 },
    images: { type: [vehicleImageSchema], default: [] },
    status: {
      type: String,
      enum: Object.values(SALE_STATUS),
      default: SALE_STATUS.AVAILABLE,
    },
    featured: { type: Boolean, default: false },
    listingType: { type: String, default: 'sale', immutable: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        ret.model = ret.vehicleModel;
        delete ret.vehicleModel;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

carSaleSchema.index({ status: 1, isActive: 1 });
carSaleSchema.index({ brand: 1 });
carSaleSchema.index({ price: 1 });
carSaleSchema.index({ featured: 1 });
carSaleSchema.index({ brand: 'text', vehicleModel: 'text', description: 'text' });

carSaleSchema.virtual('primaryImage').get(function (this: ICarSaleDocument) {
  const primary = this.images.find((img) => img.isPrimary);
  return primary?.url ?? this.images[0]?.url ?? null;
});

carSaleSchema.virtual('displayName').get(function (this: ICarSaleDocument) {
  return `${this.year} ${this.brand} ${this.vehicleModel}`;
});

const CarSale: Model<ICarSaleDocument> =
  mongoose.model<ICarSaleDocument>('CarSale', carSaleSchema);

export default CarSale;
