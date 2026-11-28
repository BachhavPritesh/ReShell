import { Types } from 'mongoose';
import { emitToUser } from '../../sockets/emitter';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import { sendExpoPushToUser } from '../../utils/push';
import { User } from '../users/user.model';
import {
  Notification,
  type INotificationData,
  type NotificationType,
} from './notification.model';

export interface CreateNotificationInput {
  recipient: string | Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  data?: INotificationData;
}

export async function createNotification(input: CreateNotificationInput) {
  const notification = await Notification.create({
    recipient: input.recipient,
    type: input.type,
    title: input.title,
    body: input.body,
    data: input.data ?? {},
  });

  const payload = notification.toJSON();
  emitToUser(String(input.recipient), 'notification:new', payload);

  void sendExpoPushToUser(String(input.recipient), {
    title: input.title,
    body: input.body,
    data: input.data
      ? Object.fromEntries(
          Object.entries(input.data)
            .filter(([, value]) => value != null)
            .map(([key, value]) => [key, String(value)]),
        )
      : {},
  });

  return notification;
}

export async function notifyAdmins(
  input: Omit<CreateNotificationInput, 'recipient'>,
): Promise<void> {
  const admins = await User.find({ role: 'admin', isActive: true, isSuspended: false }).select(
    '_id',
  );
  await Promise.all(
    admins.map((admin) => createNotification({ ...input, recipient: admin._id })),
  );
}

export async function listNotifications(
  userId: string,
  query: { page?: unknown; limit?: unknown; unreadOnly?: boolean },
) {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter: Record<string, unknown> = { recipient: userId };
  if (query.unreadOnly) filter.readAt = null;

  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { $set: { readAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const result = await Notification.updateMany(
    { recipient: userId, readAt: null },
    { $set: { readAt: new Date() } },
  );
  return result.modifiedCount;
}

export async function deleteNotification(userId: string, notificationId: string): Promise<void> {
  const notification = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: userId,
  });
  if (!notification) throw ApiError.notFound('Notification not found');
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return Notification.countDocuments({ recipient: userId, readAt: null });
}

export async function registerPushToken(userId: string, token: string): Promise<void> {
  await User.updateOne({ _id: userId }, { $addToSet: { expoPushTokens: token } });
}

export async function removePushToken(userId: string, token: string): Promise<void> {
  await User.updateOne({ _id: userId }, { $pull: { expoPushTokens: token } });
}
