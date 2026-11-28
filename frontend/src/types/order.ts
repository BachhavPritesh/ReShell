import type { Product } from './product';
import type { Seller } from './seller';

export type OrderStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';

export type ShippingAddress = {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
};

export type Order = {
  id: string;
  product: Product;
  buyer: Seller;
  seller: Seller;
  price: number;
  shippingAddress: ShippingAddress;
  note: string;
  status: OrderStatus;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
};
