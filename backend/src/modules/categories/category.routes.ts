import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as categoryController from './category.controller';
import {
  categoryIdentifierParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from './category.validation';

const router = Router();

router.get('/', categoryController.list);
router.get(
  '/:id',
  validate(categoryIdentifierParamSchema, 'params'),
  categoryController.getOne,
);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(createCategorySchema),
  categoryController.create,
);
router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(categoryIdentifierParamSchema, 'params'),
  validate(updateCategorySchema),
  categoryController.update,
);
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(categoryIdentifierParamSchema, 'params'),
  categoryController.remove,
);

export default router;
