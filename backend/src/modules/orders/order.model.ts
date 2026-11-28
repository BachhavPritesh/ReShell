import { Schema, Types, model, type HydratedDocument, type Model } from 'mongoose';
import { applyJsonTransform } from '../../utils/mongoose';

export const ORDER_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IShippingAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface IOrder {
  product: Types.ObjectId;
  buyer: Types.ObjectId;
  seller: Types.ObjectId;
  price: number;
  shippingAddress: IShippingAddress;
  note: string;
  status: OrderStatus;
  acceptedAt?: Date | null;
  rejectedAt?: Date | null;
  rejectionReason: string;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderDocument = HydratedDocument<IOrder>;
export type OrderModel = Model<IOrder>;

const shippingAddressSchema = new Schema<IShippingAddress>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    addressLine1: { type: String, required: true, trim: true, maxlength: 200 },
    addressLine2: { type: String, default: '', trim: true, maxlength: 200 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    postalCode: { type: String, required: true, trim: true, maxlength: 20 },
  },
  { _id: false },
);

const orderSchema = new Schema<IOrder, OrderModel>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    buyer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    price: { type: Number, required: true, min: 0 },
    shippingAddress: { type: shippingAddressSchema, required: true },
    note: { type: String, default: '', trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
      index: true,
    },
    acceptedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

orderSchema.index({ buyer: 1, createdAt: -1 });
orderSchema.index({ seller: 1, status: 1, createdAt: -1 });
orderSchema.index({ product: 1, status: 1 });

applyJsonTransform(orderSchema);

export const Order = model<IOrder, OrderModel>('Order', orderSchema);
