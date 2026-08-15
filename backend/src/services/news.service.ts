// ============================================================
// News Service
// ============================================================

import mongoose, { SortOrder } from 'mongoose';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MongoFilter = Record<string, any>;
import News, { INewsDocument } from '../models/News.model';
import cloudinaryService from './cloudinary.service';
import { conflict, notFound } from '../utils/appError';
import { buildPagination } from '../utils/apiResponse';
import { ApiResponse } from '../interfaces';
import { NEWS_STATUS } from '../constants';
import { generateSlug } from '../utils/generateCode';
import {
  CreateNewsInput,
  UpdateNewsInput,
} from '../validations/news.validation';

interface NewsQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  status?: string;
  category?: string;
  search?: string;
}

export class NewsService {
  /**
   * Creates a new news/promotion article.
   */
  async createNews(input: CreateNewsInput, authorId: string): Promise<INewsDocument> {
    const slug = generateSlug(input.title);
    const existing = await News.findOne({ slug });

    // Ensure slug uniqueness
    const finalSlug = existing ? `${slug}-${Date.now()}` : slug;

    return News.create({
      ...input,
      slug: finalSlug,
      author: authorId,
      status: NEWS_STATUS.DRAFT,
    });
  }

  /**
   * Returns a paginated list of news articles.
   */
  async listNews(query: NewsQuery): Promise<ApiResponse<INewsDocument[]>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const filter: MongoFilter = {};
    if (query.status) filter.status = query.status;
    if (query.category) filter.category = query.category;
    if (query.search) filter.$text = { $search: query.search };

    const sortField = query.sort ?? 'createdAt';
    const sortOrder: SortOrder = query.order === 'asc' ? 1 : -1;

    const [articles, total] = await Promise.all([
      News.find(filter)
        .populate('author', 'firstName lastName')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit),
      News.countDocuments(filter),
    ]);

    return {
      success: true,
      message: 'News articles retrieved successfully',
      data: articles,
      pagination: buildPagination(total, page, limit),
    };
  }

  /**
   * Returns a single article by ID or slug.
   */
  async getNewsById(id: string): Promise<INewsDocument> {
    const article = await News.findById(id).populate('author', 'firstName lastName');
    if (!article) throw notFound('News article');
    return article;
  }

  async getNewsBySlug(slug: string): Promise<INewsDocument> {
    const article = await News.findOne({ slug, status: NEWS_STATUS.PUBLISHED }).populate(
      'author',
      'firstName lastName',
    );
    if (!article) throw notFound('News article');
    return article;
  }

  /**
   * Updates an existing news article.
   */
  async updateNews(id: string, input: UpdateNewsInput): Promise<INewsDocument> {
    const article = await News.findById(id);
    if (!article) throw notFound('News article');

    // Re-generate slug if title changed
    let slug = article.slug;
    if (input.title && input.title !== article.title) {
      const newSlug = generateSlug(input.title);
      const existing = await News.findOne({ slug: newSlug, _id: { $ne: id } });
      slug = existing ? `${newSlug}-${Date.now()}` : newSlug;
    }

    const updated = await News.findByIdAndUpdate(
      id,
      { $set: { ...input, slug } },
      { new: true, runValidators: true },
    );

    return updated!;
  }

  /**
   * Publishes or archives a news article.
   */
  async updateStatus(id: string, status: string): Promise<INewsDocument> {
    const article = await News.findById(id);
    if (!article) throw notFound('News article');

    const updates: Record<string, unknown> = { status };
    if (status === NEWS_STATUS.PUBLISHED && !article.publishedAt) {
      updates.publishedAt = new Date();
    }

    const updated = await News.findByIdAndUpdate(id, { $set: updates }, { new: true });
    return updated!;
  }

  /**
   * Uploads and sets a featured image for a news article.
   */
  async uploadFeaturedImage(id: string, file: Express.Multer.File): Promise<INewsDocument> {
    const article = await News.findById(id);
    if (!article) throw notFound('News article');

    // Delete old image if it exists
    if (article.featuredImagePublicId) {
      await cloudinaryService.deleteImage(article.featuredImagePublicId);
    }

    const { url, publicId } = await cloudinaryService.uploadImage(
      file.buffer,
      'news',
      `news-${id}`,
    );

    const updated = await News.findByIdAndUpdate(
      id,
      { featuredImage: url, featuredImagePublicId: publicId },
      { new: true },
    );

    return updated!;
  }

  /**
   * Deletes a news article and its Cloudinary image.
   */
  async deleteNews(id: string): Promise<void> {
    const article = await News.findById(id);
    if (!article) throw notFound('News article');

    if (article.featuredImagePublicId) {
      await cloudinaryService.deleteImage(article.featuredImagePublicId);
    }

    await News.findByIdAndDelete(id);
  }
}

export default new NewsService();
