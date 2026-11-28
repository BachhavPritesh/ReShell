export type NotificationType = 'order' | 'listing' | 'price' | 'system';

export type NotificationTarget =
  | { type: 'orders' }
  | { type: 'product'; id: string }
  | { type: 'listings' }
  | { type: 'settings' };

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  target?: NotificationTarget;
};
