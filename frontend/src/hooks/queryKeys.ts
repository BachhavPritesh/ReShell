import type { ProductFilters, SortOption } from '@/types';

export const queryKeys = {
  products: ['products'] as const,
  myListings: ['products', 'mine'] as const,
  wishlist: ['wishlist'] as const,
  productSearch: (filters: ProductFilters, sort: SortOption) =>
    ['products', 'search', filters, sort] as const,
  product: (id: string) => ['product', id] as const,
  seller: (id: string) => ['seller', id] as const,
  orders: ['orders'] as const,
  ordersByRole: (role?: 'buyer' | 'seller') => ['orders', role ?? 'all'] as const,
};
