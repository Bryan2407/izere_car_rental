/**
 * @swagger
 * tags:
 *   name: News
 *   description: News, promotions, and announcements
 */

import { Router } from 'express';
import newsController from '../controllers/news.controller';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { validate } from '../middleware/validate';
import { uploadSingle } from '../middleware/upload';
import { uploadLimiter } from '../middleware/rateLimiter';
import { USER_ROLES } from '../constants';
import {
  createNewsSchema,
  updateNewsSchema,
  updateNewsStatusSchema,
} from '../validations/news.validation';

const router = Router();

// ---- Public routes (read-only) ----
router.get('/', newsController.list.bind(newsController));
router.get('/slug/:slug', newsController.getBySlug.bind(newsController));

// ---- Protected routes ----
router.use(authenticate);

router.get(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER, USER_ROLES.STAFF),
  newsController.getOne.bind(newsController),
);

router.post(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  validate(createNewsSchema),
  newsController.create.bind(newsController),
);

router.patch(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  validate(updateNewsSchema),
  newsController.update.bind(newsController),
);

router.patch(
  '/:id/status',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  validate(updateNewsStatusSchema),
  newsController.updateStatus.bind(newsController),
);

router.post(
  '/:id/image',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  uploadLimiter,
  uploadSingle,
  newsController.uploadImage.bind(newsController),
);

router.delete(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN),
  newsController.remove.bind(newsController),
);

export default router;
