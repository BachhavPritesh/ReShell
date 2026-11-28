import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/store/preferencesStore';
import { resolveTheme, type ResolvedTheme } from '@/utils/theme';

import {
  layout,
  motion,
  palette,
  radii,
  shadows,
  spacing,
  typography,
  type ThemeColors,
} from './tokens';

type ThemeContextValue = {
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  shadows: typeof shadows;
  motion: typeof motion;
  layout: typeof layout;
  isDark: boolean;
  mode: ResolvedTheme;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = usePreferencesStore((state) => state.theme);
  const systemScheme = useColorScheme();
  const mode = resolveTheme(preference, systemScheme);
  const colors = palette[mode];

  const navigationTheme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.textPrimary,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [colors, mode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      colors,
      spacing,
      radii,
      typography,
      shadows,
      motion,
      layout,
      isDark: mode === 'dark',
      mode,
    }),
    [colors, mode],
  );

  return (
    <ThemeContext.Provider value={value}>
      <NavigationThemeProvider value={navigationTheme}>{children}</NavigationThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
}
