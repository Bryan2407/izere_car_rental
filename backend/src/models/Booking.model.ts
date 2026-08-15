// ============================================================
// Booking Model
// ============================================================

import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { IBookingCost } from '../interfaces';
import { BOOKING_STATUS, RENTAL_TYPE } from '../constants';

export interface IBookingDocument extends Document {
  bookingCode: string;
  customer: Types.ObjectId;
  vehicle: Types.ObjectId;
  startDate: Date;
  endDate: Date;
  pickupLocation: string;
  dropoffLocation?: string;
  pickupTime?: string;
  returnTime?: string;
  rentalType: string;
  status: string;
  cost: IBookingCost;
  notes?: string;
  cancelReason?: string;
  confirmedBy?: Types.ObjectId;
  completedBy?: Types.ObjectId;
  cancelledBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const bookingCostSchema = new Schema<IBookingCost>(
  {
    rentalDays: { type: Number, required: true },
    dailyPrice: { type: Number, required: true },
    rentalCost: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    deposit: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    remainingBalance: { type: Number, required: true },
  },
  { _id: false },
);

const bookingSchema = new Schema<IBookingDocument>(
  {
    bookingCode: { type: String, required: true, unique: true, uppercase: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: [true, 'Customer is required'] },
    vehicle: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: [true, 'Vehicle is required'] },
    startDate: { type: Date, required: [true, 'Start date is required'] },
    endDate: { type: Date, required: [true, 'End date is required'] },
    pickupLocation: { type: String, required: [true, 'Pickup location is required'], trim: true },
    dropoffLocation: { type: String, trim: true },
    pickupTime: { type: String, trim: true },
    returnTime: { type: String, trim: true },
    rentalType: { type: String, enum: Object.values(RENTAL_TYPE), required: true },
    status: { type: String, enum: Object.values(BOOKING_STATUS), default: BOOKING_STATUS.PENDING },
    cost: { type: bookingCostSchema, required: true },
    notes: { type: String, trim: true, maxlength: 500 },
    cancelReason: { type: String, trim: true },
    confirmedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    completedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    cancelledBy: { type: Schema.Types.ObjectId, ref: 'User' },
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

bookingSchema.index({ customer: 1 });
bookingSchema.index({ vehicle: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ startDate: 1, endDate: 1 });
// bookingCode já tem índice via unique: true na definição do campo

const Booking: Model<IBookingDocument> = mongoose.model<IBookingDocument>('Booking', bookingSchema);
export default Booking;
