/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Business intelligence reports
 */

import { Router } from 'express';
import reportController from '../controllers/report.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { USER_ROLES } from '../constants';

const router = Router();

router.use(authenticate);
router.use(authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER));

/**
 * @swagger
 * /reports/{period}:
 *   get:
 *     summary: Generate a report for the given period
 *     tags: [Reports]
 *     parameters:
 *       - in: path
 *         name: period
 *         required: true
 *         schema:
 *           type: string
 *           enum: [daily, weekly, monthly, yearly]
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Reference date (defaults to today)
 */
router.get('/:period', reportController.generate.bind(reportController));
router.get('/:period/revenue-by-method', reportController.revenueByMethod.bind(reportController));

export default router;
