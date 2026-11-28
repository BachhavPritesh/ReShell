import { Schema, Types, model, type HydratedDocument, type Model } from 'mongoose';
import { env } from '../../config/env';
import { applyJsonTransform } from '../../utils/mongoose';

export const PRODUCT_CONDITIONS = ['new', 'like_new', 'good', 'fair'] as const;
export type ProductCondition = (typeof PRODUCT_CONDITIONS)[number];

export const PRODUCT_STATUSES = ['active', 'sold', 'hidden', 'deleted'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export interface IProductImage {
  url: string;
  publicId: string;
}

export interface IProductLocation {
  city?: string;
  state?: string;
}

export interface IProductSpec {
  label: string;
  value: string;
}

export interface IProduct {
  title: string;
  description: string;
  price: number;
  originalPrice?: number | null;
  category: Types.ObjectId;
  images: IProductImage[];
  condition: ProductCondition;
  brand?: string;
  location?: IProductLocation;
  seller: Types.ObjectId;
  status: ProductStatus;
  views: number;
  isFeatured: boolean;
  specs: IProductSpec[];
  soldAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductDocument = HydratedDocument<IProduct>;
export type ProductModel = Model<IProduct>;

const imageSchema = new Schema<IProductImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false },
);

const locationSchema = new Schema<IProductLocation>(
  {
    city: { type: String, trim: true, maxlength: 80, default: '' },
    state: { type: String, trim: true, maxlength: 80, default: '' },
  },
  { _id: false },
);

const specSchema = new Schema<IProductSpec>(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    value: { type: String, required: true, trim: true, maxlength: 120 },
  },
  { _id: false },
);

const productSchema = new Schema<IProduct, ProductModel>(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    price: { type: Number, required: true, min: 0, max: 1_000_000_000 },
    originalPrice: { type: Number, min: 0, max: 1_000_000_000, default: null },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (images: IProductImage[]) => images.length <= env.MAX_PRODUCT_IMAGES,
        message: `A listing can have at most ${env.MAX_PRODUCT_IMAGES} images`,
      },
    },
    condition: { type: String, enum: PRODUCT_CONDITIONS, required: true, index: true },
    brand: { type: String, trim: true, maxlength: 80, default: '' },
    location: { type: locationSchema, default: () => ({}) },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: PRODUCT_STATUSES,
      default: 'active',
      index: true,
    },
    views: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    specs: { type: [specSchema], default: [] },
    soldAt: { type: Date, default: null },
  },
  { timestamps: true },
);

productSchema.index(
  { title: 'text', description: 'text', brand: 'text' },
  { weights: { title: 10, brand: 5, description: 1 }, name: 'product_text' },
);
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, category: 1, price: 1, createdAt: -1 });
productSchema.index({ status: 1, condition: 1, price: 1 });
productSchema.index({ status: 1, 'location.city': 1, createdAt: -1 });
productSchema.index({ seller: 1, status: 1, createdAt: -1 });

applyJsonTransform(productSchema);

export const Product = model<IProduct, ProductModel>('Product', productSchema);
