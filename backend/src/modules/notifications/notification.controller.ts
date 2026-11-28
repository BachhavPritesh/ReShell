import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/ApiResponse';
import { asyncHandler } from '../../utils/asyncHandler';
import * as notificationService from './notification.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await notificationService.listNotifications(
    req.user!._id.toString(),
    req.validatedQuery,
  );
  return sendSuccess(res, { notifications: items }, 'Notifications fetched', 200, meta);
});

export const unreadCount = asyncHandler(async (req: Request, res: Response) => {
  const count = await notificationService.getUnreadNotificationCount(
    req.user!._id.toString(),
  );
  return sendSuccess(res, { unreadCount: count }, 'Unread notification count');
});

export const markRead = asyncHandler(async (req: Request, res: Response) => {
  const notification = await notificationService.markNotificationRead(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { notification }, 'Notification marked as read');
});

export const markAllRead = asyncHandler(async (req: Request, res: Response) => {
  const updated = await notificationService.markAllNotificationsRead(
    req.user!._id.toString(),
  );
  return sendSuccess(res, { updated }, 'All notifications marked as read');
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.deleteNotification(
    req.user!._id.toString(),
    req.params.id as string,
  );
  return sendSuccess(res, { deleted: true }, 'Notification deleted');
});

export const registerPushToken = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.registerPushToken(
    req.user!._id.toString(),
    req.body.token,
  );
  return sendSuccess(res, { registered: true }, 'Push token registered');
});

export const removePushToken = asyncHandler(async (req: Request, res: Response) => {
  await notificationService.removePushToken(
    req.user!._id.toString(),
    req.body.token,
  );
  return sendSuccess(res, { removed: true }, 'Push token removed');
});
