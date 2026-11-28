import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as orderController from './order.controller';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  rejectOrderSchema,
} from './order.validation';

const router = Router();

router.use(authenticate);

router.get('/', validate(listOrdersQuerySchema, 'query'), orderController.list);
router.post('/', validate(createOrderSchema), orderController.create);
router.get('/:id', validate(orderIdParamSchema, 'params'), orderController.getOne);
router.patch('/:id/accept', validate(orderIdParamSchema, 'params'), orderController.accept);
router.patch(
  '/:id/reject',
  validate(orderIdParamSchema, 'params'),
  validate(rejectOrderSchema),
  orderController.reject,
);
router.patch('/:id/cancel', validate(orderIdParamSchema, 'params'), orderController.cancel);

export default router;
