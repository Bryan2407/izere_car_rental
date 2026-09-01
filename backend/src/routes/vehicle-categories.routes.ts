/**
 * @swagger
 * tags:
 *   name: VehicleCategories
 *   description: Vehicle category management
 */

import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { USER_ROLES } from '../constants';

// ---- Inline model (simple enough to not need a separate file) ----
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 50 },
    description: { type: String, trim: true, maxlength: 200, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

const VehicleCategory =
  mongoose.models['VehicleCategory'] ??
  mongoose.model('VehicleCategory', categorySchema);

const router = Router();

/**
 * @swagger
 * /vehicle-categories:
 *   get:
 *     tags: [VehicleCategories]
 *     summary: List all vehicle categories
 *     security: []
 *     responses:
 *       200:
 *         description: Categories retrieved
 */
router.get('/', async (_req, res, next) => {
  try {
    const categories = await VehicleCategory.find().sort({ name: 1 });
    sendSuccess(res, 200, 'Categories retrieved', { categories });
  } catch (e) {
    next(e);
  }
});

// ---- Protected ----
router.use(authenticate);

/**
 * @swagger
 * /vehicle-categories:
 *   post:
 *     tags: [VehicleCategories]
 *     summary: Create a vehicle category (admin only)
 */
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
      const category = await VehicleCategory.create({ name: name.trim(), description: description?.trim() ?? '' });
      sendSuccess(res, 201, 'Category created', { category });
    } catch (e) {
      next(e);
    }
  },
);

/**
 * @swagger
 * /vehicle-categories/{id}:
 *   patch:
 *     tags: [VehicleCategories]
 *     summary: Update a vehicle category
 */
router.patch(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN, USER_ROLES.MANAGER),
  async (req, res, next) => {
    try {
      const { name, description } = req.body as { name?: string; description?: string };
      const category = await VehicleCategory.findByIdAndUpdate(
        req.params.id,
        { $set: { ...(name && { name: name.trim() }), ...(description !== undefined && { description: description.trim() }) } },
        { new: true, runValidators: true },
      );
      if (!category) { sendError(res, 404, 'Category not found'); return; }
      sendSuccess(res, 200, 'Category updated', { category });
    } catch (e) {
      next(e);
    }
  },
);

/**
 * @swagger
 * /vehicle-categories/{id}:
 *   delete:
 *     tags: [VehicleCategories]
 *     summary: Delete a vehicle category
 */
router.delete(
  '/:id',
  authorize(USER_ROLES.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const category = await VehicleCategory.findByIdAndDelete(req.params.id);
      if (!category) { sendError(res, 404, 'Category not found'); return; }
      sendSuccess(res, 200, 'Category deleted');
    } catch (e) {
      next(e);
    }
  },
);

export default router;
