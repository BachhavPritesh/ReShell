import { Router } from 'express';
import { authenticate, optionalAuthenticate } from '../../middleware/auth.middleware';
import { parseJsonFields } from '../../middleware/parse.middleware';
import { uploadLimiter } from '../../middleware/rate-limit.middleware';
import { uploadProductImages } from '../../middleware/upload.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as productController from './product.controller';
import {
  createProductSchema,
  listProductsQuerySchema,
  myListingsQuerySchema,
  productIdParamSchema,
  updateProductSchema,
} from './product.validation';

const router = Router();

const multipartProductFields = ['images', 'location', 'specs', 'removeImagePublicIds'];

router.get(
  '/',
  validate(listProductsQuerySchema, 'query'),
  productController.list,
);

router.get(
  '/my/listings',
  authenticate,
  validate(myListingsQuerySchema, 'query'),
  productController.myListings,
);

router.post(
  '/images',
  authenticate,
  uploadLimiter,
  uploadProductImages,
  productController.uploadImages,
);

router.post(
  '/',
  authenticate,
  uploadLimiter,
  uploadProductImages,
  parseJsonFields(multipartProductFields),
  validate(createProductSchema),
  productController.create,
);

router.get(
  '/:id',
  optionalAuthenticate,
  validate(productIdParamSchema, 'params'),
  productController.getOne,
);

router.patch(
  '/:id',
  authenticate,
  uploadLimiter,
  uploadProductImages,
  parseJsonFields(multipartProductFields),
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema),
  productController.update,
);

router.delete(
  '/:id',
  authenticate,
  validate(productIdParamSchema, 'params'),
  productController.remove,
);

router.patch(
  '/:id/sold',
  authenticate,
  validate(productIdParamSchema, 'params'),
  productController.markSold,
);

router.patch(
  '/:id/hide',
  authenticate,
  validate(productIdParamSchema, 'params'),
  productController.hide,
);

router.patch(
  '/:id/unhide',
  authenticate,
  validate(productIdParamSchema, 'params'),
  productController.unhide,
);

export default router;
