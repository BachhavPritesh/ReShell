import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from '@/store/storage';
import type { ThemePreference } from '@/utils/theme';

export type NotificationPreferences = {
  messages: boolean;
  listingActivity: boolean;
  priceDrops: boolean;
  productUpdates: boolean;
};

export type PrivacyPreferences = {
  showOnlineStatus: boolean;
  showPhoneNumber: boolean;
  personalizedRecommendations: boolean;
};

type PreferencesState = {
  theme: ThemePreference;
  city: string;
  notifications: NotificationPreferences;
  privacy: PrivacyPreferences;
  hasHydrated: boolean;
  setTheme: (theme: ThemePreference) => void;
  setCity: (city: string) => void;
  setNotificationPref: (key: keyof NotificationPreferences, value: boolean) => void;
  setPrivacyPref: (key: keyof PrivacyPreferences, value: boolean) => void;
  resetPreferences: () => void;
  setHasHydrated: (value: boolean) => void;
};

const defaultNotifications: NotificationPreferences = {
  messages: true,
  listingActivity: true,
  priceDrops: true,
  productUpdates: false,
};

const defaultPrivacy: PrivacyPreferences = {
  showOnlineStatus: true,
  showPhoneNumber: false,
  personalizedRecommendations: true,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      city: 'Mumbai',
      notifications: defaultNotifications,
      privacy: defaultPrivacy,
      hasHydrated: false,
      setTheme: (theme) => set({ theme }),
      setCity: (city) => set({ city }),
      setNotificationPref: (key, value) =>
        set((state) => ({
          notifications: { ...state.notifications, [key]: value },
        })),
      setPrivacyPref: (key, value) =>
        set((state) => ({
          privacy: { ...state.privacy, [key]: value },
        })),
      resetPreferences: () =>
        set({
          theme: 'system',
          city: 'Mumbai',
          notifications: defaultNotifications,
          privacy: defaultPrivacy,
        }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'resell.preferences',
      version: 1,
      storage: zustandStorage,
      partialize: ({ theme, city, notifications, privacy }) => ({
        theme,
        city,
        notifications,
        privacy,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
