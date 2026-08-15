// ============================================================
// News Controller
// ============================================================

import { Request, Response, NextFunction } from 'express';
import newsService from '../services/news.service';
import { sendSuccess } from '../utils/apiResponse';
import { createAuditLog } from '../middleware/auditLogger';
import { AUDIT_ACTIONS } from '../constants';
import { param } from '../utils/paramHelpers';
import { CreateNewsInput, UpdateNewsInput } from '../validations/news.validation';

export class NewsController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as CreateNewsInput;
      const article = await newsService.createNews(input, req.user!.userId);
      sendSuccess(res, 201, 'News article created successfully', { article });
    } catch (err) {
      next(err);
    }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as {
        page?: string;
        limit?: string;
        sort?: string;
        order?: 'asc' | 'desc';
        status?: string;
        category?: string;
        search?: string;
      };
      const result = await newsService.listNews({
        page: query.page ? parseInt(query.page) : undefined,
        limit: query.limit ? parseInt(query.limit) : undefined,
        sort: query.sort,
        order: query.order,
        status: query.status,
        category: query.category,
        search: query.search,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getBySlug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const article = await newsService.getNewsBySlug(param(req.params.slug));
      sendSuccess(res, 200, 'News article retrieved successfully', { article });
    } catch (err) {
      next(err);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const article = await newsService.getNewsById(param(req.params.id));
      sendSuccess(res, 200, 'News article retrieved successfully', { article });
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = req.body as UpdateNewsInput;
      const article = await newsService.updateNews(param(req.params.id), input);
      sendSuccess(res, 200, 'News article updated successfully', { article });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body as { status: string };
      const id = param(req.params.id);
      const article = await newsService.updateStatus(id, status);

      if (status === 'published') {
        await createAuditLog({
          action: AUDIT_ACTIONS.NEWS_PUBLISHED,
          req,
          targetId: id,
          targetModel: 'News',
          details: { title: article.title },
        });
      }

      sendSuccess(res, 200, 'Article status updated successfully', { article });
    } catch (err) {
      next(err);
    }
  }

  async uploadImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ success: false, message: 'No image file provided' });
        return;
      }
      const article = await newsService.uploadFeaturedImage(param(req.params.id), file);
      sendSuccess(res, 200, 'Featured image uploaded successfully', { article });
    } catch (err) {
      next(err);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await newsService.deleteNews(param(req.params.id));
      sendSuccess(res, 200, 'News article deleted successfully');
    } catch (err) {
      next(err);
    }
  }
}

export default new NewsController();
