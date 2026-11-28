import type {
  AppNotification,
  CategoryId,
  Condition,
  ListingStatus,
  Order,
  OrderStatus,
  Product,
  Seller,
  ShippingAddress,
} from '@/types';
import { absoluteImageUrl } from './apiClient';

export type ApiUserSummary = {
  id: string;
  name: string;
  avatar?: { url: string } | null;
  rating?: number;
  reviewCount?: number;
  isEmailVerified?: boolean;
  location?: { city?: string; state?: string };
  createdAt?: string;
};

export type ApiProduct = {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number | null;
  category: { id: string; slug: string; name: string; icon?: string } | string;
  brand?: string;
  condition: string;
  images: { url: string; publicId?: string }[];
  location?: { city?: string; state?: string };
  postedAt?: string;
  createdAt: string;
  views?: number;
  seller: ApiUserSummary | string;
  status: string;
  isFeatured?: boolean;
  specs?: { label: string; value: string }[];
};

export type ApiOrder = {
  id: string;
  product: ApiProduct;
  buyer: ApiUserSummary;
  seller: ApiUserSummary;
  price: number;
  shippingAddress: ShippingAddress;
  note?: string;
  status: OrderStatus;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: {
    orderId?: string | null;
    productId?: string | null;
    reportId?: string | null;
  };
  readAt?: string | null;
  createdAt: string;
};

const API_TO_APP_CATEGORY: Record<string, CategoryId> = {
  electronics: 'electronics',
  mobiles: 'mobiles',
  computers: 'electronics',
  fashion: 'fashion',
  'home-furniture': 'furniture',
  vehicles: 'vehicles',
  books: 'books',
  sports: 'sports',
  accessories: 'fashion',
  other: 'more',
};

const APP_TO_API_SLUG: Record<CategoryId, string> = {
  mobiles: 'mobiles',
  electronics: 'electronics',
  fashion: 'fashion',
  furniture: 'home-furniture',
  vehicles: 'vehicles',
  books: 'books',
  sports: 'sports',
  more: 'other',
};

const API_TO_APP_CONDITION: Record<string, Condition> = {
  new: 'Like New',
  like_new: 'Like New',
  good: 'Good',
  fair: 'Fair',
};

const APP_TO_API_CONDITION: Record<Condition, string> = {
  'Like New': 'like_new',
  Excellent: 'good',
  Good: 'good',
  Fair: 'fair',
};

const API_TO_APP_STATUS: Record<string, ListingStatus> = {
  active: 'active',
  sold: 'sold',
  hidden: 'inactive',
  deleted: 'inactive',
};

export function apiCategorySlug(category: CategoryId): string {
  return APP_TO_API_SLUG[category];
}

export function apiCondition(condition: Condition): string {
  return APP_TO_API_CONDITION[condition];
}

export function mapApiSeller(user: ApiUserSummary): Seller {
  const location = [user.location?.city, user.location?.state].filter(Boolean).join(', ');
  return {
    id: user.id,
    name: user.name,
    avatarUrl: absoluteImageUrl(user.avatar?.url) ?? '',
    rating: user.rating ?? 0,
    reviewCount: user.reviewCount ?? 0,
    memberSince: user.createdAt ?? new Date().toISOString(),
    verified: user.isEmailVerified ?? false,
    responseTime: 'Usually responds within an hour',
    location,
  };
}

function categorySlug(product: ApiProduct): string {
  if (!product.category) return 'other';
  return typeof product.category === 'string' ? product.category : product.category.slug;
}

export function mapApiProduct(product: ApiProduct): Product {
  const slug = categorySlug(product);
  return {
    id: product.id,
    title: product.title,
    description: product.description ?? '',
    price: product.price,
    originalPrice: product.originalPrice ?? undefined,
    category: API_TO_APP_CATEGORY[slug] ?? 'more',
    brand: product.brand ?? '',
    condition: API_TO_APP_CONDITION[product.condition] ?? 'Good',
    images: (product.images ?? []).map((image) => absoluteImageUrl(image.url) ?? image.url),
    location: {
      city: product.location?.city ?? '',
      state: product.location?.state ?? '',
    },
    postedAt: product.createdAt ?? product.postedAt ?? new Date().toISOString(),
    views: product.views ?? 0,
    sellerId:
      typeof product.seller === 'string' ? product.seller : product.seller.id,
    status: API_TO_APP_STATUS[product.status] ?? 'active',
    isFeatured: Boolean(product.isFeatured),
    specs: product.specs ?? [],
  };
}

export function mapApiOrder(order: ApiOrder): Order {
  return {
    id: order.id,
    product: mapApiProduct(order.product),
    buyer: mapApiSeller(order.buyer),
    seller: mapApiSeller(order.seller),
    price: order.price,
    shippingAddress: order.shippingAddress,
    note: order.note ?? '',
    status: order.status,
    acceptedAt: order.acceptedAt ?? null,
    rejectedAt: order.rejectedAt ?? null,
    rejectionReason: order.rejectionReason ?? '',
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export function mapApiNotification(notification: ApiNotification): AppNotification {
  const type =
    notification.type === 'order'
      ? 'order'
      : notification.type === 'listing'
        ? 'listing'
        : notification.type === 'product'
          ? 'price'
          : 'system';

  const target =
    notification.type === 'order' || notification.data?.orderId
      ? ({ type: 'orders' } as const)
      : notification.data?.productId
        ? ({ type: 'product', id: notification.data.productId } as const)
        : type === 'listing'
          ? ({ type: 'listings' } as const)
          : ({ type: 'settings' } as const);

  return {
    id: notification.id,
    type,
    title: notification.title,
    body: notification.body,
    createdAt: notification.createdAt,
    read: Boolean(notification.readAt),
    target,
  };
}
