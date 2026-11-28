import type { CategoryId, Product, ProductFilters, Seller, SortOption } from '@/types';
import { apiRequest, fetchAllPages } from './apiClient';
import {
  apiCategorySlug,
  apiCondition,
  mapApiProduct,
  mapApiSeller,
  type ApiProduct,
  type ApiUserSummary,
} from './mappers';

type ApiCategory = {
  id: string;
  slug: string;
  name: string;
};

let categoryCache: Map<CategoryId, string> | null = null;
let categoryPromise: Promise<Map<CategoryId, string>> | null = null;

async function loadCategories(): Promise<Map<CategoryId, string>> {
  if (categoryCache) return categoryCache;
  if (categoryPromise) return categoryPromise;

  categoryPromise = (async () => {
    const payload = await apiRequest<{ categories: ApiCategory[] }>('/categories', {
      auth: false,
    });
    const map = new Map<CategoryId, string>();
    for (const category of payload.categories) {
      const appId = (
        {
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
        } as Record<string, CategoryId>
      )[category.slug];
      if (appId && !map.has(appId)) map.set(appId, category.id);
    }
    categoryCache = map;
    return map;
  })();

  try {
    return await categoryPromise;
  } finally {
    categoryPromise = null;
  }
}

const SORT_TO_API: Record<SortOption, string> = {
  recent: 'newest',
  'price-asc': 'price_asc',
  'price-desc': 'price_desc',
  popular: 'popular',
};

function buildQuery(filters: ProductFilters, sort: SortOption): string {
  const params = new URLSearchParams();
  params.set('sort', SORT_TO_API[sort]);
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.category) params.set('category', apiCategorySlug(filters.category));
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
  if (filters.conditions.length > 0) {
    params.set('condition', filters.conditions.map(apiCondition).join(','));
  }
  if (filters.city) params.set('city', filters.city);
  return params.toString();
}

export const productService = {
  async getAll(): Promise<Product[]> {
    const items = await fetchAllPages<ApiProduct>('/products', 'items');
    return items.map(mapApiProduct);
  },

  async search(filters: ProductFilters, sort: SortOption = 'recent'): Promise<Product[]> {
    const items = await fetchAllPages<ApiProduct>(
      `/products?${buildQuery(filters, sort)}`,
      'items',
    );
    return items.map(mapApiProduct);
  },

  async getById(id: string): Promise<Product> {
    const payload = await apiRequest<{ product: ApiProduct }>(`/products/${id}`);
    return mapApiProduct(payload.product);
  },

  async getSeller(id: string): Promise<Seller> {
    const isMe = id === 'me';
    const payload = await apiRequest<{ user: ApiUserSummary & { memberSince?: string } }>(
      isMe ? '/users/me' : `/users/${id}`,
    );
    return mapApiSeller({
      ...payload.user,
      createdAt: payload.user.memberSince ?? payload.user.createdAt,
    });
  },

  async incrementViews(_id: string): Promise<void> {
    // The API increments views when a non-owner opens a listing.
  },

  async getMyListings(): Promise<Product[]> {
    const items = await fetchAllPages<ApiProduct>('/products/my/listings', 'items');
    return items.map(mapApiProduct);
  },

  async getWishlistProducts(): Promise<Product[]> {
    const payload = await apiRequest<{ items: { product: ApiProduct }[] }>(
      '/wishlist?limit=100',
    );
    return payload.items.filter((item) => item.product).map((item) => mapApiProduct(item.product));
  },

  async categoryId(category: CategoryId): Promise<string> {
    const map = await loadCategories();
    const id = map.get(category);
    if (!id) throw new Error('That category is not available right now.');
    return id;
  },
};
