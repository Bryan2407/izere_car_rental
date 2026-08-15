// ============================================================
// Customer Model
// ============================================================

import mongoose, { Document, Model, Schema } from 'mongoose';
import { ICustomer } from '../interfaces';

export interface ICustomerDocument extends Omit<ICustomer, '_id'>, Document {}

const customerSchema = new Schema<ICustomerDocument>(
  {
    firstName: { type: String, required: [true, 'First name is required'], trim: true, maxlength: 50 },
    lastName: { type: String, required: [true, 'Last name is required'], trim: true, maxlength: 50 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: { type: String, required: [true, 'Phone number is required'], trim: true },
    nationalId: { type: String, trim: true },
    driverLicense: { type: String, trim: true },
    address: { type: String, trim: true },
    avatar: { type: String },
    isActive: { type: Boolean, default: true },
    totalBookings: { type: Number, default: 0 },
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

// email já tem índice via unique: true na definição do campo
customerSchema.index({ phone: 1 });
customerSchema.index({ firstName: 'text', lastName: 'text', email: 'text' });

customerSchema.virtual('fullName').get(function (this: ICustomerDocument) {
  return `${this.firstName} ${this.lastName}`;
});

const Customer: Model<ICustomerDocument> = mongoose.model<ICustomerDocument>('Customer', customerSchema);
export default Customer;
