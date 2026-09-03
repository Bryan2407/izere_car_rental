// ============================================================
// Vehicle Service
// ============================================================

import mongoose, { SortOrder } from 'mongoose';

// Mongoose 9 uses RootFilterQuery instead of FilterQuery
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MongoFilter = Record<string, any>;
import Vehicle, { IVehicleDocument } from '../models/Vehicle.model';
import vehicleCategoryService from './vehicleCategory.service';
import cloudinaryService from './cloudinary.service';
import { badRequest, notFound, conflict } from '../utils/appError';
import { MAX_VEHICLE_IMAGES } from '../constants';
import { buildPagination } from '../utils/apiResponse';
import { ApiResponse } from '../interfaces';
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  VehicleQueryInput,
} from '../validations/vehicle.validation';

export class VehicleService {
  /**
   * Creates a new vehicle record.
   */
  async createVehicle(input: CreateVehicleInput, createdBy: string): Promise<IVehicleDocument> {
    const existing = await Vehicle.findOne({ plateNumber: input.plateNumber.toUpperCase() });
    if (existing) throw conflict(`A vehicle with plate number '${input.plateNumber}' already exists`);

    const category = input.categoryId
      ? await vehicleCategoryService.getCategoryById(input.categoryId)
      : undefined;

    const vehicle = await Vehicle.create({
      ...input,
      ...(category && { category: category.name, categoryId: category._id }),
      createdBy,
    });
    return vehicle;
  }

  /**
   * Returns a paginated, filtered list of RENTAL vehicles.
   * Sale vehicles live in the CarSale collection and are NEVER returned here.
   */
  async listVehicles(query: VehicleQueryInput): Promise<ApiResponse<IVehicleDocument[]>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const filter: MongoFilter = { isActive: true };

    if (query.status) filter.status = query.status;
    if (query.rentalType) filter.rentalType = query.rentalType;
    if (query.transmission) filter.transmission = query.transmission;
    if (query.fuelType) filter.fuelType = query.fuelType;
    if (query.minPrice || query.maxPrice) {
      filter.dailyPrice = {};
      if (query.minPrice) filter.dailyPrice.$gte = query.minPrice;
      if (query.maxPrice) filter.dailyPrice.$lte = query.maxPrice;
    }
    if (query.search) {
      filter.$text = { $search: query.search };
    }

    const sortField = query.sort ?? 'createdAt';
    const sortOrder: SortOrder = query.order === 'asc' ? 1 : -1;

    const [vehicles, total] = await Promise.all([
      Vehicle.find(filter)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'firstName lastName'),
      Vehicle.countDocuments(filter),
    ]);

    return {
      success: true,
      message: 'Vehicles retrieved successfully',
      data: vehicles,
      pagination: buildPagination(total, page, limit),
    };
  }

  /**
   * Returns a single vehicle by ID.
   */
  async getVehicleById(id: string): Promise<IVehicleDocument> {
    const vehicle = await Vehicle.findById(id).populate('createdBy', 'firstName lastName');
    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');
    return vehicle;
  }

  /**
   * Updates vehicle fields.
   */
  async updateVehicle(id: string, input: UpdateVehicleInput): Promise<IVehicleDocument> {
    if (input.plateNumber) {
      const existing = await Vehicle.findOne({
        plateNumber: input.plateNumber.toUpperCase(),
        _id: { $ne: id },
      });
      if (existing) throw conflict(`Plate number '${input.plateNumber}' is already in use`);
    }

    const category = input.categoryId
      ? await vehicleCategoryService.getCategoryById(input.categoryId)
      : undefined;

    const vehicle = await Vehicle.findByIdAndUpdate(
      id,
      {
        $set: {
          ...input,
          ...(category && { category: category.name, categoryId: category._id }),
        },
      },
      { new: true, runValidators: true },
    );

    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');
    return vehicle;
  }

  /**
   * Hard-deletes a vehicle — removes permanently from MongoDB and deletes images from Cloudinary.
   */
  async deleteVehicle(id: string): Promise<void> {
    const vehicle = await Vehicle.findById(id);
    if (!vehicle) throw notFound('Vehicle');

    // Delete images from Cloudinary before removing the document
    if (vehicle.images.length > 0) {
      await cloudinaryService.deleteImages(vehicle.images);
    }

    await Vehicle.findByIdAndDelete(id);
  }

  /**
   * Updates vehicle status.
   */
  async updateStatus(id: string, status: string): Promise<IVehicleDocument> {
    const vehicle = await Vehicle.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    );
    if (!vehicle) throw notFound('Vehicle');
    return vehicle;
  }

  /**
   * Uploads new images, appends to existing image list.
   */
  async uploadImages(
    id: string,
    files: Express.Multer.File[],
  ): Promise<IVehicleDocument> {
    const vehicle = await Vehicle.findById(id);
    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');

    if (vehicle.images.length + files.length > MAX_VEHICLE_IMAGES) {
      throw badRequest(`A vehicle can have at most ${MAX_VEHICLE_IMAGES} images`);
    }

    const updatedImages = await cloudinaryService.uploadVehicleImages(
      files,
      id,
      vehicle.images,
    );

    vehicle.images = updatedImages;
    await vehicle.save();
    return vehicle;
  }

  /**
   * Removes a specific image from a vehicle by its publicId.
   */
  async removeImage(vehicleId: string, publicId: string): Promise<IVehicleDocument> {
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');

    const imageIndex = vehicle.images.findIndex((img) => img.publicId === publicId);
    if (imageIndex === -1) throw notFound('Image');

    await cloudinaryService.deleteImage(publicId);

    vehicle.images.splice(imageIndex, 1);

    // Re-assign primary if the removed image was primary
    if (vehicle.images.length > 0 && !vehicle.images.some((img) => img.isPrimary)) {
      vehicle.images[0].isPrimary = true;
    }

    await vehicle.save();
    return vehicle;
  }

  /**
   * Sets a specific image as the primary/cover image.
   */
  async setPrimaryImage(vehicleId: string, publicId: string): Promise<IVehicleDocument> {
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || !vehicle.isActive) throw notFound('Vehicle');

    const targetImage = vehicle.images.find((img) => img.publicId === publicId);
    if (!targetImage) throw notFound('Image');

    vehicle.images = vehicle.images.map((img) => ({
      ...img,
      isPrimary: img.publicId === publicId,
    }));

    await vehicle.save();
    return vehicle;
  }
}

export default new VehicleService();
