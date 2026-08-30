// ============================================================
// Vehicle Category Validation Schemas
// ============================================================

import { z } from 'zod';

export const createVehicleCategorySchema = z.object({
  name: z.string().min(1, 'Category name is required').max(50).trim(),
  description: z.string().min(1, 'Category description is required').max(500).trim(),
});

export type CreateVehicleCategoryInput = z.infer<typeof createVehicleCategorySchema>;
