import {
  discountPercent,
  formatChatTime,
  formatCount,
  formatINR,
  formatMemberSince,
  timeAgo,
} from '@/utils/format';

describe('formatINR', () => {
  test('formats whole rupee amounts with Indian grouping', () => {
    expect(formatINR(28000)).toBe('₹28,000');
    expect(formatINR(1250000)).toBe('₹12,50,000');
    expect(formatINR(0)).toBe('₹0');
  });
});

describe('discountPercent', () => {
  test('returns rounded discount percentage', () => {
    expect(discountPercent(42000, 52000)).toBe(19);
  });

  test('returns null when there is no valid original price', () => {
    expect(discountPercent(42000)).toBeNull();
    expect(discountPercent(42000, 0)).toBeNull();
    expect(discountPercent(42000, 40000)).toBeNull();
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-11-18T12:00:00.000Z');

  test('handles seconds, minutes, hours, and days', () => {
    expect(timeAgo('2026-11-18T11:59:30.000Z', now)).toBe('just now');
    expect(timeAgo('2026-11-18T11:55:00.000Z', now)).toBe('5m ago');
    expect(timeAgo('2026-11-18T09:00:00.000Z', now)).toBe('3h ago');
    expect(timeAgo('2026-11-16T12:00:00.000Z', now)).toBe('2d ago');
  });

  test('falls back to a short date for older listings', () => {
    const old = '2026-10-01T12:00:00.000Z';
    const expected = new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(old));
    expect(timeAgo(old, now)).toBe(expected);
  });
});

describe('formatChatTime', () => {
  const now = new Date(2026, 10, 18, 12, 0, 0);

  test('shows time for today and label for yesterday', () => {
    expect(formatChatTime(new Date(2026, 10, 18, 9, 5).toISOString(), now)).toMatch(
      /9:05/,
    );
    expect(
      formatChatTime(new Date(2026, 10, 17, 20, 0).toISOString(), now),
    ).toBe('Yesterday');
  });
});

describe('formatMemberSince', () => {
  test('formats month and year', () => {
    expect(formatMemberSince('2024-03-10T00:00:00.000Z')).toBe(
      'Member since March 2024',
    );
  });
});

describe('formatCount', () => {
  test('uses compact notation and lowercase k', () => {
    expect(formatCount(950)).toBe('950');
    expect(formatCount(1200)).toBe('1.2k');
    expect(formatCount(1000000)).toBe('1M');
  });
});
