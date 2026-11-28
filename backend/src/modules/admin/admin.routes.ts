import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as adminController from './admin.controller';
import {
  adminIdParamSchema,
  adminReportsQuerySchema,
  adminUpdateReportSchema,
  adminUsersQuerySchema,
  moderateProductSchema,
  suspendUserSchema,
} from './admin.validation';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get(
  '/reports',
  validate(adminReportsQuerySchema, 'query'),
  adminController.listReports,
);
router.patch(
  '/reports/:id',
  validate(adminIdParamSchema, 'params'),
  validate(adminUpdateReportSchema),
  adminController.updateReport,
);
router.patch(
  '/products/:id/moderate',
  validate(adminIdParamSchema, 'params'),
  validate(moderateProductSchema),
  adminController.moderateProduct,
);
router.patch(
  '/users/:id/suspend',
  validate(adminIdParamSchema, 'params'),
  validate(suspendUserSchema),
  adminController.suspendUser,
);
router.get(
  '/users',
  validate(adminUsersQuerySchema, 'query'),
  adminController.listUsers,
);
router.get('/stats', adminController.stats);

export default router;
