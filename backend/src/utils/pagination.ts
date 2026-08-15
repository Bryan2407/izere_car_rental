// ============================================================
// Pagination Utility
// ============================================================

import { Request } from 'express';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../constants';

export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
  sort: string;
  order: 'asc' | 'desc';
}

/**
 * Parses and sanitizes pagination query params from the request.
 */
export const parsePagination = (req: Request): ParsedPagination => {
  const page = Math.max(1, parseInt(String(req.query.page ?? DEFAULT_PAGE), 10) || DEFAULT_PAGE);
  const rawLimit = parseInt(String(req.query.limit ?? DEFAULT_LIMIT), 10) || DEFAULT_LIMIT;
  const limit = Math.min(rawLimit, MAX_LIMIT);
  const skip = (page - 1) * limit;
  const sort = String(req.query.sort ?? 'createdAt');
  const order = req.query.order === 'asc' ? 'asc' : 'desc';

  return { page, limit, skip, sort, order };
};
