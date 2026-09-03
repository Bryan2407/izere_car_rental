// ============================================================
// CarSale Service
// All business logic for vehicles listed for sale.
// Sales vehicles are NEVER mixed with rental vehicles.
// ============================================================

import { SortOrder } from 'mongoose';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MongoFilter = Record<string, any>;

import CarSale, { ICarSaleDocument } from '../models/CarSale.model';
import SaleCategory from '../models/SaleCategory.model';
import cloudinaryService from './cloudinary.service';
import { notFound, conflict, badRequest } from '../utils/appError';
import { buildPagination } from '../utils/apiResponse';
import { ApiResponse } from '../interfaces';
import { MAX_VEHICLE_IMAGES } from '../constants';

export interface CarSaleQueryInput {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  status?: string;
  brand?: string;
  fuelType?: string;
  transmission?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  minMileage?: number;
  maxMileage?: number;
  category?: string;
  featured?: boolean;
  search?: string;
}

export interface CreateCarSaleInput {
  brand: string;
  vehicleModel: string;
  year: number;
  price: number;
  mileage?: number;
  transmission: string;
  fuelType: string;
  engine?: string;
  color?: string;
  seats?: number;
  doors?: number;
  categoryId?: string;
  location: string;
  description?: string;
  featured?: boolean;
}

export type UpdateCarSaleInput = Partial<CreateCarSaleInput> & {
  status?: string;
  isActive?: boolean;
};

export class CarSaleService {
  /**
   * Creates a new car sale listing.
   */
  async createListing(input: CreateCarSaleInput, createdBy: string): Promise<ICarSaleDocument> {
    let category: { name: string; _id: unknown } | null | undefined;
    if (input.categoryId) {
      category = await SaleCategory.findById(input.categoryId);
      if (!category) throw notFound('Sale category');
    }

    const listing = await CarSale.create({
      ...input,
      ...(category && {
        category: (category as { name: string }).name,
        categoryId: (category as { _id: unknown })._id as string,
      }),
      createdBy,
    });

    return listing;
  }

  /**
   * Returns a paginated, filtered list of car sale listings.
   * Only returns active listings for public queries.
   */
  async listListings(
    query: CarSaleQueryInput,
    adminView = false,
  ): Promise<ApiResponse<ICarSaleDocument[]>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const filter: MongoFilter = adminView ? {} : { isActive: true };

    if (query.status) filter.status = query.status;
    if (query.brand) filter.brand = new RegExp(query.brand, 'i');
    if (query.fuelType) filter.fuelType = query.fuelType;
    if (query.transmission) filter.transmission = query.transmission;
    if (query.category) filter.category = new RegExp(query.category, 'i');
    if (query.featured !== undefined) filter.featured = query.featured;

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filter.price = {};
      if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
      if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
    }
    if (query.minYear !== undefined || query.maxYear !== undefined) {
      filter.year = {};
      if (query.minYear !== undefined) filter.year.$gte = query.minYear;
      if (query.maxYear !== undefined) filter.year.$lte = query.maxYear;
    }
    if (query.minMileage !== undefined || query.maxMileage !== undefined) {
      filter.mileage = {};
      if (query.minMileage !== undefined) filter.mileage.$gte = query.minMileage;
      if (query.maxMileage !== undefined) filter.mileage.$lte = query.maxMileage;
    }
    if (query.search) {
      filter.$text = { $search: query.search };
    }

    const sortField = query.sort ?? 'createdAt';
    const sortOrder: SortOrder = query.order === 'asc' ? 1 : -1;

    const [listings, total] = await Promise.all([
      CarSale.find(filter)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'firstName lastName'),
      CarSale.countDocuments(filter),
    ]);

    return {
      success: true,
      message: 'Car sale listings retrieved successfully',
      data: listings,
      pagination: buildPagination(total, page, limit),
    };
  }

  /**
   * Returns a single listing by ID.
   */
  async getListingById(id: string, adminView = false): Promise<ICarSaleDocument> {
    const listing = await CarSale.findById(id).populate('createdBy', 'firstName lastName');
    if (!listing || (!adminView && !listing.isActive)) throw notFound('Car sale listing');
    return listing;
  }

  /**
   * Updates a car sale listing.
   */
  async updateListing(id: string, input: UpdateCarSaleInput): Promise<ICarSaleDocument> {
    let category: { name: string; _id: unknown } | null | undefined;
    if (input.categoryId) {
      category = await SaleCategory.findById(input.categoryId);
      if (!category) throw notFound('Sale category');
    }

    const listing = await CarSale.findByIdAndUpdate(
      id,
      {
        $set: {
          ...input,
          ...(category && {
            category: (category as { name: string }).name,
            categoryId: category._id,
          }),
        },
      },
      { new: true, runValidators: true },
    );

    if (!listing) throw notFound('Car sale listing');
    return listing;
  }

  /**
   * Deletes a car sale listing and all associated Cloudinary images.
   */
  async deleteListing(id: string): Promise<void> {
    const listing = await CarSale.findById(id);
    if (!listing) throw notFound('Car sale listing');

    if (listing.images.length > 0) {
      await cloudinaryService.deleteImages(listing.images);
    }

    await CarSale.findByIdAndDelete(id);
  }

  /**
   * Uploads images for a car sale listing.
   */
  async uploadImages(id: string, files: Express.Multer.File[]): Promise<ICarSaleDocument> {
    const listing = await CarSale.findById(id);
    if (!listing || !listing.isActive) throw notFound('Car sale listing');

    if (listing.images.length + files.length > MAX_VEHICLE_IMAGES) {
      throw badRequest(`A listing can have at most ${MAX_VEHICLE_IMAGES} images`);
    }

    const updatedImages = await cloudinaryService.uploadVehicleImages(
      files,
      id,
      listing.images,
    );

    listing.images = updatedImages;
    await listing.save();
    return listing;
  }

  /**
   * Removes a specific image by publicId.
   */
  async removeImage(id: string, publicId: string): Promise<ICarSaleDocument> {
    const listing = await CarSale.findById(id);
    if (!listing || !listing.isActive) throw notFound('Car sale listing');

    const idx = listing.images.findIndex((img) => img.publicId === publicId);
    if (idx === -1) throw notFound('Image');

    await cloudinaryService.deleteImage(publicId);
    listing.images.splice(idx, 1);

    if (listing.images.length > 0 && !listing.images.some((img) => img.isPrimary)) {
      listing.images[0].isPrimary = true;
    }

    await listing.save();
    return listing;
  }

  /**
   * Sets a specific image as primary.
   */
  async setPrimaryImage(id: string, publicId: string): Promise<ICarSaleDocument> {
    const listing = await CarSale.findById(id);
    if (!listing || !listing.isActive) throw notFound('Car sale listing');

    const target = listing.images.find((img) => img.publicId === publicId);
    if (!target) throw notFound('Image');

    listing.images = listing.images.map((img) => ({
      ...img,
      isPrimary: img.publicId === publicId,
    }));

    await listing.save();
    return listing;
  }
}

export default new CarSaleService();
