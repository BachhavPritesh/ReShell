import { io, type Socket } from 'socket.io-client';

import { queryKeys } from '@/hooks/queryKeys';
import { queryClient } from '@/providers/queryClient';
import { useToastStore } from '@/store/toastStore';
import { API_ORIGIN } from './apiClient';
import { notificationsService } from './notificationsService';

let socket: Socket | null = null;
let socketToken: string | null = null;

function invalidateOrders(): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
  void queryClient.invalidateQueries({ queryKey: queryKeys.products });
  void queryClient.invalidateQueries({ queryKey: queryKeys.myListings });
}

export function connectSocket(token: string): Socket {
  if (socket && socketToken === token) return socket;
  disconnectSocket();

  socketToken = token;
  socket = io(API_ORIGIN, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: Infinity,
  });

  socket.on('order:created', () => {
    invalidateOrders();
    void notificationsService.sync().catch(() => undefined);
  });

  socket.on('order:updated', () => {
    invalidateOrders();
    void notificationsService.sync().catch(() => undefined);
  });

  socket.on('notification:new', (payload?: { title?: string; body?: string }) => {
    void notificationsService.sync().catch(() => undefined);
    if (payload?.title) {
      useToastStore.getState().show({
        message: payload.body ? `${payload.title}: ${payload.body}` : payload.title,
      });
    }
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
  }
  socket = null;
  socketToken = null;
}
