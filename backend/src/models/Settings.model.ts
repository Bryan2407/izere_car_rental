// ============================================================
// Settings Model — singleton company configuration
// ============================================================

import mongoose, { Document, Model, Schema } from 'mongoose';

export interface ISettingsDocument extends Document {
  depositPercentage: number;       // default 20
  premiumDeliveryFee: number;      // RWF
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  notifications: {
    booking: boolean;
    payment: boolean;
    cancellation: boolean;
    whatsapp: boolean;
  };
  updatedAt: Date;
}

const settingsSchema = new Schema<ISettingsDocument>(
  {
    depositPercentage: { type: Number, default: 20, min: 1, max: 100 },
    premiumDeliveryFee: { type: Number, default: 25000, min: 0 },
    companyName: { type: String, default: 'Izere Car Rental', trim: true },
    companyPhone: { type: String, default: '+250 788 123 456', trim: true },
    companyEmail: { type: String, default: 'hello@izerecarrental.rw', trim: true },
    companyAddress: { type: String, default: 'KG 7 Ave, Kigali, Rwanda', trim: true },
    notifications: {
      booking: { type: Boolean, default: true },
      payment: { type: Boolean, default: true },
      cancellation: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: false },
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

const Settings: Model<ISettingsDocument> = mongoose.model<ISettingsDocument>('Settings', settingsSchema);
export default Settings;
