import { pageUrl } from '@/utils/apiUrl';

describe('pageUrl', () => {
  test('does not duplicate limit when the path already sets one', () => {
    const url = new URL(
      pageUrl('/products?limit=100&sort=newest', 2, 100),
      'http://localhost',
    );

    expect(url.searchParams.getAll('limit')).toEqual(['100']);
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('sort')).toBe('newest');
  });

  test('adds pagination params to a bare path', () => {
    const url = new URL(pageUrl('/products', 1, 100), 'http://localhost');

    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('limit')).toBe('100');
  });

  test('overrides an existing page and limit', () => {
    const url = new URL(
      pageUrl('/products?page=3&limit=20', 2, 100),
      'http://localhost',
    );

    expect(url.searchParams.getAll('page')).toEqual(['2']);
    expect(url.searchParams.getAll('limit')).toEqual(['100']);
  });
});
