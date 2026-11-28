import { profileSchema } from '@/features/profile/profileSchema';
import { resolveTheme } from '@/utils/theme';

describe('resolveTheme', () => {
  test('honors explicit light and dark preferences', () => {
    expect(resolveTheme('light', 'dark')).toBe('light');
    expect(resolveTheme('dark', 'light')).toBe('dark');
  });

  test('resolves system preference from OS scheme with light fallback', () => {
    expect(resolveTheme('system', 'dark')).toBe('dark');
    expect(resolveTheme('system', 'light')).toBe('light');
    expect(resolveTheme('system', null)).toBe('light');
    expect(resolveTheme('system', undefined)).toBe('light');
  });
});

describe('profileSchema', () => {
  test('validates editable profile fields', () => {
    expect(
      profileSchema.safeParse({
        name: 'Riya Kapoor',
        email: 'riya@resell.app',
        phone: '+91 98765 43210',
        city: 'Mumbai',
        state: 'Maharashtra',
        bio: 'Selling electronics and books.',
        avatarUrl: '',
      }).success,
    ).toBe(true);

    expect(
      profileSchema.safeParse({
        name: 'R',
        email: 'bad',
        phone: '123',
        city: '',
        state: '',
        bio: 'a'.repeat(200),
        avatarUrl: '',
      }).success,
    ).toBe(false);
  });
});
