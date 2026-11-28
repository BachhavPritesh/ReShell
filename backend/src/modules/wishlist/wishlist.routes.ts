import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as wishlistController from './wishlist.controller';
import {
  wishlistProductParamSchema,
  wishlistQuerySchema,
} from './wishlist.validation';

const router = Router();

router.use(authenticate);

router.get('/', validate(wishlistQuerySchema, 'query'), wishlistController.list);
router.get(
  '/:productId',
  validate(wishlistProductParamSchema, 'params'),
  wishlistController.check,
);
router.post(
  '/:productId',
  validate(wishlistProductParamSchema, 'params'),
  wishlistController.add,
);
router.delete(
  '/:productId',
  validate(wishlistProductParamSchema, 'params'),
  wishlistController.remove,
);

export default router;
