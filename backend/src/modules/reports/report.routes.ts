import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as reportController from './report.controller';
import { createReportSchema, myReportsQuerySchema } from './report.validation';

const router = Router();

router.use(authenticate);

router.post('/', validate(createReportSchema), reportController.create);
router.get('/my', validate(myReportsQuerySchema, 'query'), reportController.myReports);

export default router;
