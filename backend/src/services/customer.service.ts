// ============================================================
// Customer Service
// ============================================================

import mongoose, { SortOrder } from 'mongoose';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MongoFilter = Record<string, any>;
import Customer, { ICustomerDocument } from '../models/Customer.model';
import cloudinaryService from './cloudinary.service';
import { conflict, notFound } from '../utils/appError';
import { buildPagination } from '../utils/apiResponse';
import { ApiResponse } from '../interfaces';
import {
  CreateCustomerInput,
  UpdateCustomerInput,
} from '../validations/customer.validation';

interface CustomerQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
  isActive?: boolean;
}

export class CustomerService {
  /**
   * Registers a new customer.
   */
  async createCustomer(input: CreateCustomerInput): Promise<ICustomerDocument> {
    const existing = await Customer.findOne({ email: input.email });
    if (existing) throw conflict('A customer with this email already exists');

    return Customer.create(input);
  }

  /**
   * Returns a paginated, filtered list of customers.
   */
  async listCustomers(query: CustomerQuery): Promise<ApiResponse<ICustomerDocument[]>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const filter: MongoFilter = {};

    if (typeof query.isActive === 'boolean') filter.isActive = query.isActive;
    else filter.isActive = true;

    if (query.search) {
      filter.$text = { $search: query.search };
    }

    const sortField = query.sort ?? 'createdAt';
    const sortOrder: SortOrder = query.order === 'asc' ? 1 : -1;

    const [customers, total] = await Promise.all([
      Customer.find(filter).sort({ [sortField]: sortOrder }).skip(skip).limit(limit),
      Customer.countDocuments(filter),
    ]);

    return {
      success: true,
      message: 'Customers retrieved successfully',
      data: customers,
      pagination: buildPagination(total, page, limit),
    };
  }

  /**
   * Returns a single customer by ID.
   */
  async getCustomerById(id: string): Promise<ICustomerDocument> {
    const customer = await Customer.findById(id);
    if (!customer || !customer.isActive) throw notFound('Customer');
    return customer;
  }

  /**
   * Updates customer profile details.
   */
  async updateCustomer(id: string, input: UpdateCustomerInput): Promise<ICustomerDocument> {
    const customer = await Customer.findByIdAndUpdate(
      id,
      { $set: input },
      { new: true, runValidators: true },
    );
    if (!customer || !customer.isActive) throw notFound('Customer');
    return customer;
  }

  /**
   * Uploads and sets a customer avatar.
   */
  async updateAvatar(id: string, file: Express.Multer.File): Promise<ICustomerDocument> {
    const customer = await Customer.findById(id);
    if (!customer || !customer.isActive) throw notFound('Customer');

    // Delete old avatar if it exists
    // We store only URL, so we derive publicId from URL or keep it separate
    // For simplicity, we just overwrite

    const { url } = await cloudinaryService.uploadImage(file.buffer, 'avatars', `customer-${id}`);

    const updated = await Customer.findByIdAndUpdate(
      id,
      { avatar: url },
      { new: true },
    );

    return updated!;
  }

  /**
   * Hard-deletes a customer — removes permanently from MongoDB.
   */
  async deleteCustomer(id: string): Promise<void> {
    const customer = await Customer.findById(id);
    if (!customer) throw notFound('Customer');
    await Customer.findByIdAndDelete(id);
  }
}

export default new CustomerService();
