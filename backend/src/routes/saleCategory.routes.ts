/**
 * @swagger
 * tags:
 *   name: SaleCategories
 *   description: Categories for vehicles listed for sale
 */

import { Router } from 'express';
import SaleCategory from '../models/SaleCategory.model';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { USER_ROLES } from '../constants';

const router = Router();

/**
 * @swagger
 * /sale-categories:
 *   get:
 *     tags: [SaleCategories]
 *     summary: List all sale categories
 *     security: []
 */
router.get('/', async (_req, res, next) => {
  try {
    const categories = await SaleCategory.find({ isActive: true }).sort({ name: 1 });
    sendSuccess(res, 200, 'Sale categories retrieved', { categories });
  } catch (e) {
    next(e);
  }
});

// ---- Protected ----
router.use(authenticate);

router.post(
  '/',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  async (req, res, next) => {
    try {
      const { name, description } = req.body as { name?: string; description?: string };
      if (!name?.trim()) {
        sendError(res, 400, 'Category name is required');
        return;
      }
      const category = await SaleCategory.create({
        name: name.trim(),
        description: description?.trim() ?? '',
      });
      sendSuccess(res, 201, 'Sale category created', { category });
    } catch (e) {
      next(e);
    }
  },
);

router.patch(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  async (req, res, next) => {
    try {
      const { name, description, isActive } = req.body as {
        name?: string;
        description?: string;
        isActive?: boolean;
      };
      const category = await SaleCategory.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            ...(name && { name: name.trim() }),
            ...(description !== undefined && { description: description.trim() }),
            ...(typeof isActive === 'boolean' && { isActive }),
          },
        },
        { new: true, runValidators: true },
      );
      if (!category) {
        sendError(res, 404, 'Category not found');
        return;
      }
      sendSuccess(res, 200, 'Sale category updated', { category });
    } catch (e) {
      next(e);
    }
  },
);

router.delete(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const category = await SaleCategory.findByIdAndDelete(req.params.id);
      if (!category) {
        sendError(res, 404, 'Category not found');
        return;
      }
      sendSuccess(res, 200, 'Sale category deleted');
    } catch (e) {
      next(e);
    }
  },
);

export default router;
