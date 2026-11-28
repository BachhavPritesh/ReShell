import type {
  CategoryId,
  Condition,
  Product,
  ProductFilters,
  SortOption,
} from '@/types';

export const DEFAULT_FILTERS: ProductFilters = {
  query: '',
  conditions: [],
};

export function filterProducts(
  products: Product[],
  filters: ProductFilters,
): Product[] {
  const query = filters.query.trim().toLowerCase();

  return products.filter((product) => {
    if (product.status !== 'active') return false;

    if (
      query &&
      !`${product.title} ${product.brand} ${product.description}`
        .toLowerCase()
        .includes(query)
    ) {
      return false;
    }

    if (filters.category && product.category !== filters.category) return false;

    if (
      filters.minPrice !== undefined &&
      product.price < filters.minPrice
    ) {
      return false;
    }

    if (
      filters.maxPrice !== undefined &&
      product.price > filters.maxPrice
    ) {
      return false;
    }

    if (
      filters.conditions.length > 0 &&
      !filters.conditions.includes(product.condition)
    ) {
      return false;
    }

    if (filters.city && product.location.city !== filters.city) return false;

    return true;
  });
}

export function sortProducts(products: Product[], sort: SortOption): Product[] {
  const next = [...products];

  switch (sort) {
    case 'price-asc':
      return next.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return next.sort((a, b) => b.price - a.price);
    case 'popular':
      return next.sort(
        (a, b) =>
          b.views - a.views ||
          new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime(),
      );
    case 'recent':
    default:
      return next.sort(
        (a, b) =>
          new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime(),
      );
  }
}

export function applyFilters(
  products: Product[],
  filters: ProductFilters,
  sort: SortOption = 'recent',
): Product[] {
  return sortProducts(filterProducts(products, filters), sort);
}

export function reorderByCity(products: Product[], city: string): Product[] {
  const inCity: Product[] = [];
  const elsewhere: Product[] = [];

  for (const product of products) {
    if (product.location.city === city) inCity.push(product);
    else elsewhere.push(product);
  }

  return [...inCity, ...elsewhere];
}

export function recommendedProducts(
  products: Product[],
  favoriteCategories: CategoryId[],
  limit = 6,
  currentUserId?: string,
): Product[] {
  const favoriteSet = new Set(favoriteCategories);

  return products
    .filter(
      (product) =>
        product.status === 'active' &&
        product.sellerId !== 'me' &&
        (!currentUserId || product.sellerId !== currentUserId) &&
        !product.isFeatured,
    )
    .sort((a, b) => {
      const aFavorite = favoriteSet.has(a.category) ? 1 : 0;
      const bFavorite = favoriteSet.has(b.category) ? 1 : 0;
      if (aFavorite !== bFavorite) return bFavorite - aFavorite;
      return b.views - a.views;
    })
    .slice(0, limit);
}

export function activeConditions(conditions: Condition[]): Condition[] {
  return [...new Set(conditions)];
}
