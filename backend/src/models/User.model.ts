// ============================================================
// User Model - Staff, Manager, Super Admin
// ============================================================

import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { IUser } from '../interfaces';
import { USER_ROLES } from '../constants';
import { env } from '../config/env';

export interface IUserDocument extends Omit<IUser, '_id'>, Document {
  isLocked: boolean;
  incLoginAttempts(): Promise<void>;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUserDocument>(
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
    password: { type: String, required: [true, 'Password is required'], minlength: 8, select: false },
    role: { type: String, enum: Object.values(USER_ROLES), default: USER_ROLES.STAFF },
    phone: { type: String, trim: true },
    avatar: { type: String },
    isActive: { type: Boolean, default: true },
    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    passwordChangedAt: { type: Date },
    passwordLastChangedAt: { type: Date },  // tracks 7-day cooldown for self-service changes
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshTokens: { type: [String], default: [], select: false },
    lastLogin: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
  },
);

// email já tem índice via unique: true na definição do campo
userSchema.index({ role: 1 });

userSchema.virtual('isLocked').get(function (this: IUserDocument) {
  return !!(this.lockUntil && this.lockUntil > new Date());
});

userSchema.pre<IUserDocument>('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, env.BCRYPT_SALT_ROUNDS);
  this.passwordChangedAt = new Date(Date.now() - 1000);
});

userSchema.methods.comparePassword = async function (
  this: IUserDocument,
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.incLoginAttempts = async function (this: IUserDocument): Promise<void> {
  const lockTime = env.LOCK_TIME_MINUTES * 60 * 1000;
  if (this.lockUntil && this.lockUntil < new Date()) {
    await this.updateOne({ $set: { loginAttempts: 1 }, $unset: { lockUntil: 1 } });
    return;
  }
  const newAttempts = this.loginAttempts + 1;
  const updates: Record<string, unknown> = { loginAttempts: newAttempts };
  if (newAttempts >= env.MAX_LOGIN_ATTEMPTS) {
    updates.lockUntil = new Date(Date.now() + lockTime);
  }
  await this.updateOne({ $set: updates });
};

const User: Model<IUserDocument> = mongoose.model<IUserDocument>('User', userSchema);
export default User;
