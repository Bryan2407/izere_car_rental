// ============================================================
// News Validation Schemas
// ============================================================

import { z } from 'zod';
import { NEWS_CATEGORY, NEWS_STATUS } from '../constants';

const categories = [
  NEWS_CATEGORY.PROMOTION,
  NEWS_CATEGORY.NEW_VEHICLE,
  NEWS_CATEGORY.DISCOUNT,
  NEWS_CATEGORY.ANNOUNCEMENT,
  NEWS_CATEGORY.GENERAL,
] as const;

const statuses = [NEWS_STATUS.DRAFT, NEWS_STATUS.PUBLISHED, NEWS_STATUS.ARCHIVED] as const;

export const createNewsSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200).trim(),
  content: z.string().min(1, 'Content is required'),
  excerpt: z.string().max(500).trim().optional(),
  category: z.enum(categories),
  tags: z.array(z.string().trim().max(50)).max(10).optional(),
});

export const updateNewsSchema = createNewsSchema.partial();

export const updateNewsStatusSchema = z.object({
  status: z.enum(statuses),
});

export const newsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
  status: z.enum(statuses).optional(),
  category: z.enum(categories).optional(),
  search: z.string().trim().optional(),
});

export type CreateNewsInput = z.infer<typeof createNewsSchema>;
export type UpdateNewsInput = z.infer<typeof updateNewsSchema>;
