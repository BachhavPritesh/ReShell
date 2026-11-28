import type { TextStyle, ViewStyle } from 'react-native';

export const palette = {
  light: {
    background: '#F8FAFC',
    backgroundMuted: '#F1F5F9',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#EEF2F7',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    primary: '#5B46F6',
    primaryPressed: '#4338CA',
    primarySoft: '#EEF2FF',
    onPrimary: '#FFFFFF',
    success: '#10B981',
    successSoft: '#ECFDF5',
    danger: '#F43F5E',
    dangerSoft: '#FFF1F2',
    warning: '#F59E0B',
    warningSoft: '#FFFBEB',
    star: '#F59E0B',
    overlay: 'rgba(15,23,42,0.48)',
    overlayBorder: 'rgba(255,255,255,0.2)',
    imageOverlay: 'rgba(15,23,42,0.78)',
    onImage: '#FFFFFF',
    skeleton: '#E2E8F0',
  },
  dark: {
    background: '#090B12',
    backgroundMuted: '#0F1320',
    surface: '#121624',
    surfaceElevated: '#1A2033',
    surfaceMuted: '#1B2135',
    border: '#242C42',
    borderStrong: '#36415E',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    primary: '#818CF8',
    primaryPressed: '#A5B4FC',
    primarySoft: '#1E1B4B',
    onPrimary: '#090B12',
    success: '#34D399',
    successSoft: '#064E3B',
    danger: '#FB7185',
    dangerSoft: '#4C0519',
    warning: '#FBBF24',
    warningSoft: '#451A03',
    star: '#FBBF24',
    overlay: 'rgba(2,6,23,0.68)',
    overlayBorder: 'rgba(255,255,255,0.16)',
    imageOverlay: 'rgba(2,6,23,0.86)',
    onImage: '#FFFFFF',
    skeleton: '#1E2538',
  },
} as const;

export type ThemeColors = { [K in keyof typeof palette.light]: string };

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 48,
  huge: 64,
} as const;

export const layout = {
  gutter: 20,
  maxContentWidth: 560,
  tabBarHeight: 64,
} as const;

export const radii = {
  sm: 8,
  input: 12,
  card: 16,
  hero: 18,
  sheet: 24,
  full: 9999,
} as const;

export const typography = {
  display: { fontFamily: 'Inter_700Bold', fontSize: 30, lineHeight: 36 },
  h1: { fontFamily: 'Inter_700Bold', fontSize: 24, lineHeight: 30 },
  h2: { fontFamily: 'Inter_600SemiBold', fontSize: 20, lineHeight: 26 },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 17, lineHeight: 24 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  captionStrong: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 18 },
  micro: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 16 },
  priceLarge: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 34 },
  price: { fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 24 },
  tabLabel: { fontFamily: 'Inter_500Medium', fontSize: 10, lineHeight: 14 },
} as const satisfies Record<string, TextStyle>;

export const shadows = {
  floating: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
} as const satisfies Record<string, ViewStyle>;

export const motion = {
  fast: 150,
  base: 220,
  slow: 320,
} as const;
