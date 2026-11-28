import type { Product } from '@/types';
import {
  applyFilters,
  filterProducts,
  recommendedProducts,
  reorderByCity,
  sortProducts,
} from '@/utils/products';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: Math.random().toString(36),
    title: 'iPhone 13',
    description: 'Great condition phone with box and charger',
    price: 42000,
    originalPrice: 52000,
    category: 'mobiles',
    brand: 'Apple',
    condition: 'Excellent',
    images: ['https://example.com/phone.jpg'],
    location: { city: 'Mumbai', state: 'Maharashtra' },
    postedAt: '2026-11-10T10:00:00.000Z',
    views: 100,
    sellerId: 'seller-1',
    status: 'active',
    isFeatured: false,
    specs: [],
    ...overrides,
  };
}

describe('filterProducts', () => {
  test('matches title, brand, and description case-insensitively', () => {
    const products = [
      makeProduct({ id: 'a', title: 'iPhone 13', brand: 'Apple' }),
      makeProduct({ id: 'b', title: 'Sofa', brand: 'Urban Ladder', category: 'furniture', description: 'Three seater fabric sofa in grey' }),
    ];

    expect(filterProducts(products, { query: 'iphone', conditions: [] })).toHaveLength(1);
    expect(filterProducts(products, { query: 'apple', conditions: [] })).toHaveLength(1);
    expect(filterProducts(products, { query: 'charger', conditions: [] })).toHaveLength(1);
    expect(filterProducts(products, { query: '  SOFA  ', conditions: [] })).toHaveLength(1);
  });

  test('applies category, price, condition, and city filters together', () => {
    const products = [
      makeProduct({ id: 'a', price: 30000, condition: 'Good', location: { city: 'Pune', state: 'Maharashtra' } }),
      makeProduct({ id: 'b', price: 50000, condition: 'Good', location: { city: 'Pune', state: 'Maharashtra' } }),
      makeProduct({ id: 'c', price: 40000, condition: 'Fair', location: { city: 'Pune', state: 'Maharashtra' } }),
      makeProduct({ id: 'd', price: 40000, condition: 'Good', location: { city: 'Pune', state: 'Maharashtra' } }),
      makeProduct({ id: 'e', price: 40000, condition: 'Good', location: { city: 'Mumbai', state: 'Maharashtra' } }),
    ];

    const result = filterProducts(products, {
      query: '',
      category: 'mobiles',
      minPrice: 35000,
      maxPrice: 45000,
      conditions: ['Good'],
      city: 'Pune',
    });

    expect(result.map((product) => product.id)).toEqual(['d']);
  });

  test('excludes sold and inactive listings', () => {
    const products = [
      makeProduct({ id: 'active', status: 'active' }),
      makeProduct({ id: 'sold', status: 'sold' }),
      makeProduct({ id: 'inactive', status: 'inactive' }),
    ];

    expect(filterProducts(products, { query: '', conditions: [] }).map((p) => p.id)).toEqual([
      'active',
    ]);
  });
});

describe('sortProducts', () => {
  const products = [
    makeProduct({ id: 'old-popular', price: 30000, views: 500, postedAt: '2026-11-01T00:00:00.000Z' }),
    makeProduct({ id: 'new', price: 50000, views: 100, postedAt: '2026-11-15T00:00:00.000Z' }),
    makeProduct({ id: 'mid', price: 40000, views: 250, postedAt: '2026-11-10T00:00:00.000Z' }),
  ];

  test('sorts by recency, price, and popularity', () => {
    expect(sortProducts(products, 'recent').map((p) => p.id)).toEqual(['new', 'mid', 'old-popular']);
    expect(sortProducts(products, 'price-asc').map((p) => p.id)).toEqual(['old-popular', 'mid', 'new']);
    expect(sortProducts(products, 'price-desc').map((p) => p.id)).toEqual(['new', 'mid', 'old-popular']);
    expect(sortProducts(products, 'popular').map((p) => p.id)).toEqual(['old-popular', 'mid', 'new']);
  });

  test('does not mutate the source array', () => {
    const original = [...products];
    sortProducts(products, 'price-asc');
    expect(products).toEqual(original);
  });
});

describe('applyFilters', () => {
  test('filters and sorts in one pass', () => {
    const products = [
      makeProduct({ id: 'a', price: 20000 }),
      makeProduct({ id: 'b', price: 10000 }),
      makeProduct({ id: 'c', price: 30000, category: 'furniture' }),
    ];

    const result = applyFilters(
      products,
      { query: '', category: 'mobiles', conditions: [] },
      'price-desc',
    );

    expect(result.map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('reorderByCity', () => {
  test('moves products in the selected city to the front', () => {
    const products = [
      makeProduct({ id: 'mumbai', location: { city: 'Mumbai', state: 'Maharashtra' } }),
      makeProduct({ id: 'pune', location: { city: 'Pune', state: 'Maharashtra' } }),
      makeProduct({ id: 'mumbai-2', location: { city: 'Mumbai', state: 'Maharashtra' } }),
    ];

    expect(reorderByCity(products, 'Pune').map((p) => p.id)).toEqual([
      'pune',
      'mumbai',
      'mumbai-2',
    ]);
  });
});

describe('recommendedProducts', () => {
  test('excludes own and featured listings, then prioritizes favorite categories', () => {
    const products = [
      makeProduct({ id: 'own', sellerId: 'me', views: 1000 }),
      makeProduct({ id: 'featured', isFeatured: true, views: 1000 }),
      makeProduct({ id: 'fashion-low', category: 'fashion', views: 10 }),
      makeProduct({ id: 'mobile-high', category: 'mobiles', views: 200 }),
      makeProduct({ id: 'mobile-low', category: 'mobiles', views: 50 }),
    ];

    const result = recommendedProducts(products, ['mobiles'], 3);

    expect(result.map((p) => p.id)).toEqual(['mobile-high', 'mobile-low', 'fashion-low']);
  });
});
