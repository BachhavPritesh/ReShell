import { useEffect } from 'react';

import { queryClient } from '@/providers/queryClient';
import { authService } from '@/services/authService';
import { favoritesService } from '@/services/favoritesService';
import { notificationsService } from '@/services/notificationsService';
import { connectSocket, disconnectSocket } from '@/services/socket';
import { useAuthStore } from '@/store/authStore';
import { useNotificationsStore } from '@/store/notificationsStore';

export function BackendSync() {
  const hydrated = useAuthStore((state) => state.hasHydrated);
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const userId = user?.id;

  useEffect(() => {
    if (!hydrated) return;

    if (!userId) {
      disconnectSocket();
      favoritesService.clearLocal();
      useNotificationsStore.setState({ notifications: [] });
      queryClient.clear();
      return;
    }

    let active = true;

    const start = async () => {
      if (!token) {
        const refreshed = await authService.refreshSession();
        if (refreshed && active) {
          useAuthStore
            .getState()
            .signIn(refreshed.user, refreshed.token, false, refreshed.refreshToken);
        }
        return;
      }

      connectSocket(token);

      try {
        const profile = await authService.me();
        if (active) useAuthStore.getState().updateUser(profile);
      } catch {
        // A 401 is handled by the API client, which signs the user out.
      }

      if (active) {
        void favoritesService.sync().catch(() => undefined);
        void notificationsService.sync().catch(() => undefined);
      }
    };

    void start();

    return () => {
      active = false;
      disconnectSocket();
    };
  }, [hydrated, token, userId]);

  return null;
}
