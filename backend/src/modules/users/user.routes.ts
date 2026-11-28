import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { uploadLimiter } from '../../middleware/rate-limit.middleware';
import { uploadAvatar } from '../../middleware/upload.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as userController from './user.controller';
import {
  sellerListingsQuerySchema,
  updateProfileSchema,
  userIdParamSchema,
} from './user.validation';

const router = Router();

router.get('/me', authenticate, userController.getMe);
router.patch('/me', authenticate, validate(updateProfileSchema), userController.updateMe);
router.delete('/me', authenticate, userController.deactivateMe);
router.post(
  '/me/avatar',
  authenticate,
  uploadLimiter,
  uploadAvatar,
  userController.uploadAvatar,
);

router.get(
  '/:id/products',
  validate(userIdParamSchema, 'params'),
  validate(sellerListingsQuerySchema, 'query'),
  userController.getSellerProducts,
);
router.get('/:id', validate(userIdParamSchema, 'params'), userController.getPublicProfile);

export default router;
