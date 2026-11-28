import bcrypt from 'bcryptjs';
import { Schema, model, type HydratedDocument, type Model } from 'mongoose';
import { env } from '../../config/env';
import { applyJsonTransform } from '../../utils/mongoose';

export type UserRole = 'user' | 'admin';

export interface IUserLocation {
  city?: string;
  state?: string;
}

export interface IUserAvatar {
  url: string;
  publicId: string;
}

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  bio?: string;
  phone?: string;
  avatar?: IUserAvatar | null;
  location?: IUserLocation;
  isEmailVerified: boolean;
  emailVerificationTokenHash?: string | null;
  emailVerificationExpires?: Date | null;
  passwordResetTokenHash?: string | null;
  passwordResetExpires?: Date | null;
  isSuspended: boolean;
  suspendedReason?: string | null;
  isActive: boolean;
  lastSeenAt?: Date | null;
  rating: number;
  reviewCount: number;
  expoPushTokens: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export type UserDocument = HydratedDocument<IUser, IUserMethods>;
export type UserModel = Model<IUser, {}, IUserMethods>;

const SALT_ROUNDS = env.isTest ? 4 : 12;

const locationSchema = new Schema<IUserLocation>(
  {
    city: { type: String, trim: true, maxlength: 80, default: '' },
    state: { type: String, trim: true, maxlength: 80, default: '' },
  },
  { _id: false },
);

const avatarSchema = new Schema<IUserAvatar>(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false },
);

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    bio: { type: String, trim: true, maxlength: 160, default: '' },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    avatar: { type: avatarSchema, default: null },
    location: { type: locationSchema, default: () => ({}) },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false, default: null },
    emailVerificationExpires: { type: Date, select: false, default: null },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpires: { type: Date, select: false, default: null },
    isSuspended: { type: Boolean, default: false },
    suspendedReason: { type: String, default: null, maxlength: 500 },
    isActive: { type: Boolean, default: true },
    lastSeenAt: { type: Date, default: null },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    expoPushTokens: { type: [String], default: [] },
  },
  { timestamps: true },
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function comparePassword(
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

applyJsonTransform(userSchema, [
  'password',
  'emailVerificationTokenHash',
  'emailVerificationExpires',
  'passwordResetTokenHash',
  'passwordResetExpires',
  'expoPushTokens',
]);

export const User = model<IUser, UserModel>('User', userSchema);
