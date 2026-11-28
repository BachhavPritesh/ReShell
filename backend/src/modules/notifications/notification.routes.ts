import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as notificationController from './notification.controller';
import {
  notificationIdParamSchema,
  notificationListQuerySchema,
  pushTokenSchema,
} from './notification.validation';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate(notificationListQuerySchema, 'query'),
  notificationController.list,
);
router.get('/unread-count', notificationController.unreadCount);
router.patch('/read-all', notificationController.markAllRead);
router.post('/push-token', validate(pushTokenSchema), notificationController.registerPushToken);
router.delete('/push-token', validate(pushTokenSchema), notificationController.removePushToken);
router.patch(
  '/:id/read',
  validate(notificationIdParamSchema, 'params'),
  notificationController.markRead,
);
router.delete(
  '/:id',
  validate(notificationIdParamSchema, 'params'),
  notificationController.remove,
);

export default router;
