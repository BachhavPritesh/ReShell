import { useNotificationsStore } from '@/store/notificationsStore';
import { apiRequest, fetchAllPages } from './apiClient';
import { mapApiNotification, type ApiNotification } from './mappers';

export const notificationsService = {
  async list() {
    const items = await fetchAllPages<ApiNotification>('/notifications', 'notifications');
    return items.map(mapApiNotification);
  },

  async sync(): Promise<void> {
    const notifications = await this.list();
    useNotificationsStore.setState({ notifications });
  },

  async markRead(id: string): Promise<void> {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
  },

  async markAllRead(): Promise<void> {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
  },

  async remove(id: string): Promise<void> {
    await apiRequest(`/notifications/${id}`, { method: 'DELETE' });
  },

  async unreadCount(): Promise<number> {
    const payload = await apiRequest<{ unreadCount: number }>(
      '/notifications/unread-count',
    );
    return payload.unreadCount;
  },
};
