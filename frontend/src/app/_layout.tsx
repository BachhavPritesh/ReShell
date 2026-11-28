import { Stack, useRouter, useSegments, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState, Screen, ToastHost } from '@/components/common';
import { SplashOverlay } from '@/components/navigation';
import { AppProviders } from '@/providers/AppProviders';
import { useAuthStore } from '@/store/authStore';
import { useFavoritesStore } from '@/store/favoritesStore';
import { useListingsStore } from '@/store/listingsStore';
import { useNotificationsStore } from '@/store/notificationsStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { ThemeProvider, useAppFonts, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <ThemeProvider>
      <Screen>
        <View style={styles.errorRoot}>
          <EmptyState
            icon={AlertTriangle}
            title="Something went wrong"
            description={error.message || 'An unexpected error occurred.'}
            actionLabel="Try again"
            onAction={() => {
              void retry();
            }}
          />
        </View>
      </Screen>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { colors, isDark } = useTheme();
  const user = useAuthStore((state) => state.user);
  const hasSeenOnboarding = useAuthStore((state) => state.hasSeenOnboarding);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const preferencesHydrated = usePreferencesStore((state) => state.hasHydrated);
  const favoritesHydrated = useFavoritesStore((state) => state.hasHydrated);
  const listingsHydrated = useListingsStore((state) => state.hasHydrated);
  const notificationsHydrated = useNotificationsStore((state) => state.hasHydrated);
  const [fontsLoaded, fontError] = useAppFonts();
  const [showSplash, setShowSplash] = useState(true);
  const segments = useSegments();
  const router = useRouter();
  const hideSplash = useCallback(() => setShowSplash(false), []);

  const ready =
    (fontsLoaded || Boolean(fontError)) &&
    hasHydrated &&
    preferencesHydrated &&
    favoritesHydrated &&
    listingsHydrated &&
    notificationsHydrated;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const group = segments[0];

    if (!hasSeenOnboarding) {
      if (group !== '(onboarding)') router.replace('/welcome');
      return;
    }

    if (!user) {
      if (group !== '(auth)') router.replace('/login');
      return;
    }

    if (group === '(auth)' || group === '(onboarding)') {
      router.replace('/');
    }
  }, [ready, hasSeenOnboarding, user, segments, router]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={!hasSeenOnboarding}>
          <Stack.Screen name="(onboarding)" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={hasSeenOnboarding && !user}>
          <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(user)}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen
            name="product/[id]"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="listing/index"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="listing/new"
            options={{
              presentation: 'fullScreenModal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="profile/edit"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="profile/listings"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/notifications"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/settings"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/help"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/terms"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="profile/about"
            options={{ animation: 'slide_from_right' }}
          />
        </Stack.Protected>
      </Stack>
      <ToastHost />
      {showSplash ? <SplashOverlay onFinish={hideSplash} /> : null}
    </>
  );
}

export default function RootLayout() {
  const bootstrapToken = useAuthStore((state) => state.bootstrapToken);

  useEffect(() => {
    void bootstrapToken();
  }, [bootstrapToken]);

  return (
    <AppProviders>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  errorRoot: { flex: 1, justifyContent: 'center' },
});
