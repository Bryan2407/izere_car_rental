// ============================================================
// Vehicle Category Service
// ============================================================

import VehicleCategory, { IVehicleCategoryDocument } from '../models/VehicleCategory.model';
import { conflict, notFound } from '../utils/appError';
import { CreateVehicleCategoryInput } from '../validations/vehicleCategory.validation';

export class VehicleCategoryService {
  async createCategory(input: CreateVehicleCategoryInput): Promise<IVehicleCategoryDocument> {
    const existing = await VehicleCategory.findOne({ name: input.name }).collation({ locale: 'en', strength: 2 });
    if (existing) throw conflict(`The category '${input.name}' already exists`);

    return VehicleCategory.create(input);
  }

  async listCategories(): Promise<IVehicleCategoryDocument[]> {
    return VehicleCategory.find().sort({ name: 1 });
  }

  async getCategoryById(id: string): Promise<IVehicleCategoryDocument> {
    const category = await VehicleCategory.findById(id);
    if (!category) throw notFound('Vehicle category');
    return category;
  }
}

export default new VehicleCategoryService();
