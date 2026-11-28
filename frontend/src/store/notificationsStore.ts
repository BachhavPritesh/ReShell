import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { SEED_NOTIFICATIONS } from '@/data/seed';
import type { AppNotification } from '@/types';
import { zustandStorage } from './storage';

type NotificationsState = {
  notifications: AppNotification[];
  hasHydrated: boolean;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  resetNotifications: () => void;
  setHasHydrated: (value: boolean) => void;
};

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set, get) => ({
      notifications: SEED_NOTIFICATIONS,
      hasHydrated: false,
      markRead: (id) =>
        set({
          notifications: get().notifications.map((notification) =>
            notification.id === id
              ? { ...notification, read: true }
              : notification,
          ),
        }),
      markAllRead: () =>
        set({
          notifications: get().notifications.map((notification) => ({
            ...notification,
            read: true,
          })),
        }),
      remove: (id) =>
        set({
          notifications: get().notifications.filter(
            (notification) => notification.id !== id,
          ),
        }),
      resetNotifications: () => set({ notifications: SEED_NOTIFICATIONS }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'resell-notifications-v1',
      storage: zustandStorage,
      partialize: (state) => ({ notifications: state.notifications }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

export function selectUnreadCount(state: NotificationsState): number {
  return state.notifications.filter((notification) => !notification.read).length;
}
