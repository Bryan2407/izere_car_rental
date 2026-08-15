// ============================================================
// Blocked Date Model
// ============================================================

import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export interface IBlockedDateDocument extends Document {
  vehicle: Types.ObjectId;
  startDate: Date;
  endDate: Date;
  reason: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const blockedDateSchema = new Schema<IBlockedDateDocument>(
  {
    vehicle: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: [true, 'Vehicle is required'] },
    startDate: { type: Date, required: [true, 'Start date is required'] },
    endDate: { type: Date, required: [true, 'End date is required'] },
    reason: { type: String, required: [true, 'Reason is required'], trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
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

blockedDateSchema.index({ vehicle: 1, startDate: 1, endDate: 1 });

const BlockedDate: Model<IBlockedDateDocument> = mongoose.model<IBlockedDateDocument>(
  'BlockedDate',
  blockedDateSchema,
);
export default BlockedDate;
