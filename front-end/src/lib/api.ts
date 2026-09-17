/**
 * Izere Car Rental — Centralized API client
 *
 * All HTTP calls go through this module.
 * - Base URL is read from VITE_API_URL (defaults to localhost:5000)
 * - JWT access token is attached automatically from localStorage
 * - 401 responses trigger a token refresh; if that fails, the user is
 *   redirected to /admin/login
 */

import axios, { AxiosError, type AxiosRequestConfig } from "axios";

// ── Base URL ─────────────────────────────────────────────────────────────────
// Supports both VITE_API_BASE_URL (preferred) and VITE_API_URL (legacy).
// In production, set VITE_API_BASE_URL=https://izere-car-rental.onrender.com/api/v1
const BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  (import.meta.env.VITE_API_URL as string | undefined) ??
  "http://localhost:5000/api/v1";

/**
 * Image URLs from Cloudinary are already absolute. Local-development uploads
 * are returned by the API as `/uploads/...`, so resolve those against the API
 * origin instead of the frontend origin.
 */
export function resolveApiAssetUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;

  try {
    return new URL(url.startsWith("/") ? url : `/${url}`, BASE_URL).toString();
  } catch {
    return url;
  }
}

// ── SSR-safe localStorage ─────────────────────────────────────────────────────
const isBrowser = typeof window !== "undefined" && typeof localStorage !== "undefined";

// ── Token helpers ─────────────────────────────────────────────────────────────
const TOKEN_KEY = "izere_access_token";

export const tokenStore = {
  get: (): string | null => (isBrowser ? localStorage.getItem(TOKEN_KEY) : null),
  set: (token: string): void => {
    if (isBrowser) localStorage.setItem(TOKEN_KEY, token);
  },
  clear: (): void => {
    if (isBrowser) localStorage.removeItem(TOKEN_KEY);
  },
};

/** Converts the API error envelope into a message suitable for admin feedback. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: unknown }
      | undefined;

    if (Array.isArray(data?.errors) && data.errors.every((item) => typeof item === "string")) {
      return data.errors.join(", ");
    }

    if (typeof data?.message === "string" && data.message) {
      return data.message;
    }
  }

  return error instanceof Error && error.message ? error.message : fallback;
}

// ── Axios instance ────────────────────────────────────────────────────────────
export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send cookies (refresh token HttpOnly cookie)
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Refresh-token rotation on 401
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  failedQueue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };
    const requestUrl = original.url ?? "";
    const isAuthRequest =
      requestUrl.endsWith("/auth/login") || requestUrl.endsWith("/auth/refresh");

    // A failed login must reach the form so it can show its error. Likewise, a
    // failed refresh cannot be recovered by attempting another refresh.
    if (error.response?.status !== 401 || original._retry || isAuthRequest) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (token) => {
            if (original.headers) {
              original.headers.Authorization = `Bearer ${token}`;
            }
            resolve(api(original));
          },
          reject,
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const { data } = await api.post<{ data: { accessToken: string } }>(
        "/auth/refresh",
      );
      const newToken = data.data.accessToken;
      tokenStore.set(newToken);
      processQueue(null, newToken);
      if (original.headers) {
        original.headers.Authorization = `Bearer ${newToken}`;
      }
      return api(original);
    } catch (refreshError) {
      processQueue(refreshError, null);
      tokenStore.clear();
      if (isBrowser) window.location.href = "/admin/login";
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

// ── Typed helpers ─────────────────────────────────────────────────────────────

/** Unwrap the standard `{ success, message, data }` envelope. */
function unwrap<T>(res: { data: { data?: T; success: boolean; message: string } }): T {
  return res.data.data as T;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export type LoginResponse = {
  accessToken: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  };
};

export const authApi = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const res = await api.post<{ data: LoginResponse }>("/auth/login", {
      email,
      password,
    });
    return res.data.data as LoginResponse;
  },

  logout: async (refreshToken?: string): Promise<void> => {
    await api.post("/auth/logout", { refreshToken });
  },

  refresh: async (): Promise<string> => {
    const res = await api.post<{ data: { accessToken: string } }>("/auth/refresh");
    return res.data.data.accessToken;
  },

  me: async () => {
    const res = await api.get<{ data: { user: unknown } }>("/auth/me");
    return res.data.data?.user;
  },

  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<void> => {
    await api.patch("/auth/change-password", data);
  },

  passwordChangeStatus: async (): Promise<{ canChange: boolean; daysUntilEligible: number }> => {
    const res = await api.get<{ data: { canChange: boolean; daysUntilEligible: number } }>(
      "/auth/password-change-status",
    );
    return res.data.data;
  },
};

// ── Vehicles (public) ─────────────────────────────────────────────────────────

export type ApiVehicle = {
  id: string;
  _id: string;
  brand: string;
  vehicleModel: string;
  model?: string;
  year: number;
  dailyPrice: number;
  transmission: string;
  fuelType: string;
  seats: number;
  doors: number;
  images: Array<{ url: string; publicId: string; isPrimary: boolean }>;
  description?: string;
  rentalType: "self_drive" | "with_driver" | "both";
  status: string;
  plateNumber: string;
  color?: string;
  features?: string[];
  // New catalog fields
  category?: string;
  categoryId?: string;
  consumption?: string;
  luggage?: number;
  airConditioning?: boolean;
  primaryImage: string | null;
  displayName: string;
};

export type VehicleListResponse = {
  success: boolean;
  message: string;
  data: ApiVehicle[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
};

export type ApiVehicleCategory = {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};

export const vehiclesApi = {
  list: async (params?: Record<string, unknown>): Promise<VehicleListResponse> => {
    const res = await api.get<VehicleListResponse>("/vehicles", { params });
    return res.data;
  },

  getById: async (id: string): Promise<ApiVehicle> => {
    const res = await api.get<{ data: { vehicle: ApiVehicle } }>(`/vehicles/${id}`);
    return res.data.data.vehicle;
  },

  create: async (data: Record<string, unknown>): Promise<ApiVehicle> => {
    const res = await api.post<{ data: { vehicle: ApiVehicle } }>("/vehicles", data);
    return res.data.data.vehicle;
  },

  update: async (id: string, data: Record<string, unknown>): Promise<ApiVehicle> => {
    const res = await api.patch<{ data: { vehicle: ApiVehicle } }>(`/vehicles/${id}`, data);
    return res.data.data.vehicle;
  },

  updateStatus: async (id: string, status: string): Promise<ApiVehicle> => {
    const res = await api.patch<{ data: { vehicle: ApiVehicle } }>(`/vehicles/${id}/status`, { status });
    return res.data.data.vehicle;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/vehicles/${id}`);
  },

  uploadImages: async (id: string, files: File[]): Promise<ApiVehicle> => {
    const form = new FormData();
    files.forEach((f) => form.append("images", f));
    const res = await api.post<{ data: { vehicle: ApiVehicle } }>(
      `/vehicles/${id}/images`,
      form,
    );
    return res.data.data.vehicle;
  },

  setPrimaryImage: async (id: string, publicId: string): Promise<ApiVehicle> => {
    const res = await api.patch<{ data: { vehicle: ApiVehicle } }>(
      `/vehicles/${id}/images/${encodeURIComponent(publicId)}/primary`,
    );
    return res.data.data.vehicle;
  },
};

export const vehicleCategoriesApi = {
  list: async (): Promise<ApiVehicleCategory[]> => {
    const res = await api.get<{ data: { categories: ApiVehicleCategory[] } }>("/vehicle-categories");
    return res.data.data.categories ?? [];
  },

  create: async (data: Pick<ApiVehicleCategory, "name" | "description">): Promise<ApiVehicleCategory> => {
    const res = await api.post<{ data: { category: ApiVehicleCategory } }>("/vehicle-categories", data);
    return res.data.data.category;
  },
};

// ── Availability ──────────────────────────────────────────────────────────────

export const availabilityApi = {
  getAvailable: async (
    startDate: Date,
    endDate: Date,
    filters?: { rentalType?: string; transmission?: string; fuelType?: string },
  ): Promise<ApiVehicle[]> => {
    const res = await api.get<{ data: { vehicles: ApiVehicle[] } }>(
      "/bookings/availability/vehicles",
      {
        params: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          ...filters,
        },
      },
    );
    return res.data.data.vehicles ?? [];
  },

  check: async (
    vehicleId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<boolean> => {
    const res = await api.get<{ data: { available: boolean } }>(
      "/bookings/availability/check",
      {
        params: {
          vehicleId,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        },
      },
    );
    return res.data.data.available;
  },
};

// ── Customers ─────────────────────────────────────────────────────────────────

export type ApiCustomer = {
  id: string;
  _id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  email: string;
  phone: string;
  nationalId?: string;
  driverLicense?: string;
  address?: string;
  isActive: boolean;
  totalBookings: number;
  createdAt: string;
};

export const customersApi = {
  list: async (params?: Record<string, unknown>) => {
    const res = await api.get<{
      success: boolean;
      data: ApiCustomer[];
      pagination: unknown;
    }>("/customers", { params });
    return res.data;
  },

  getById: async (id: string): Promise<ApiCustomer> => {
    const res = await api.get<{ data: { customer: ApiCustomer } }>(`/customers/${id}`);
    return res.data.data.customer;
  },

  create: async (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    nationalId?: string;
    driverLicense?: string;
    address?: string;
  }): Promise<ApiCustomer> => {
    const res = await api.post<{ data: { customer: ApiCustomer } }>("/customers", data);
    return res.data.data.customer;
  },

  update: async (id: string, data: Record<string, unknown>): Promise<ApiCustomer> => {
    const res = await api.patch<{ data: { customer: ApiCustomer } }>(`/customers/${id}`, data);
    return res.data.data.customer;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/customers/${id}`);
  },
};

// ── Bookings ──────────────────────────────────────────────────────────────────

export type ApiBookingCost = {
  rentalDays: number;
  dailyPrice: number;
  rentalCost: number;
  deliveryFee: number;
  deposit: number;
  totalCost: number;
  remainingBalance: number;
};

export type ApiBooking = {
  id: string;
  _id: string;
  bookingCode: string;
  customer: ApiCustomer | string;
  vehicle: ApiVehicle | string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  dropoffLocation?: string;
  pickupTime?: string;
  returnTime?: string;
  rentalType: string;
  status: string;
  cost: ApiBookingCost;
  notes?: string;
  cancelReason?: string;
  createdAt: string;
};

export const bookingsApi = {
  list: async (params?: Record<string, unknown>) => {
    const res = await api.get<{
      success: boolean;
      data: ApiBooking[];
      pagination: unknown;
    }>("/bookings", { params });
    return res.data;
  },

  getById: async (id: string): Promise<ApiBooking> => {
    const res = await api.get<{ data: { booking: ApiBooking } }>(`/bookings/${id}`);
    return res.data.data.booking;
  },

  getByCode: async (code: string): Promise<ApiBooking> => {
    const res = await api.get<{ data: { booking: ApiBooking } }>("/bookings/lookup", {
      params: { code },
    });
    return res.data.data.booking;
  },

  create: async (data: {
    customerId: string;
    vehicleId: string;
    startDate: Date;
    endDate: Date;
    pickupLocation: string;
    dropoffLocation?: string;
    pickupTime?: string;
    returnTime?: string;
    rentalType: string;
    notes?: string;
  }): Promise<ApiBooking> => {
    const res = await api.post<{ data: { booking: ApiBooking } }>("/bookings", data);
    return res.data.data.booking;
  },

  confirm: async (id: string): Promise<ApiBooking> => {
    const res = await api.patch<{ data: { booking: ApiBooking } }>(`/bookings/${id}/confirm`);
    return res.data.data.booking;
  },

  cancel: async (id: string, reason: string): Promise<ApiBooking> => {
    const res = await api.patch<{ data: { booking: ApiBooking } }>(`/bookings/${id}/cancel`, {
      reason,
    });
    return res.data.data.booking;
  },

  complete: async (id: string): Promise<ApiBooking> => {
    const res = await api.patch<{ data: { booking: ApiBooking } }>(`/bookings/${id}/complete`);
    return res.data.data.booking;
  },

  customerHistory: async (customerId: string): Promise<ApiBooking[]> => {
    const res = await api.get<{ data: { bookings: ApiBooking[] } }>(
      `/bookings/customer/${customerId}/history`,
    );
    return res.data.data.bookings ?? [];
  },
};

// ── Payments ──────────────────────────────────────────────────────────────────

export type ApiPayment = {
  id: string;
  booking: string | ApiBooking;
  customer: string | ApiCustomer;
  amount: number;
  currency: string;
  method: "mtn_momo" | "airtel_money";
  status: "pending" | "processing" | "completed" | "failed" | "refunded";
  transactionReference?: string;
  phoneNumber: string;
  paymentDate?: string;
  verifiedAt?: string;
};

export const paymentsApi = {
  list: async (params?: Record<string, unknown>) => {
    const res = await api.get<{
      success: boolean;
      data: ApiPayment[];
      pagination: unknown;
    }>("/payments", { params });
    return res.data;
  },

  initiate: async (data: {
    bookingId: string;
    amount: number;
    method: "mtn_momo" | "airtel_money";
    phoneNumber: string;
  }): Promise<{
    id: string;
    transactionReference: string;
    amount: number;
    currency: string;
    method: string;
    status: string;
  }> => {
    const res = await api.post<{
      data: {
        payment: {
          id: string;
          transactionReference: string;
          amount: number;
          currency: string;
          method: string;
          status: string;
        };
      };
    }>("/payments/initiate", data);
    return res.data.data.payment;
  },

  verify: async (transactionReference: string): Promise<ApiPayment> => {
    const res = await api.post<{ data: { payment: ApiPayment } }>("/payments/verify", {
      transactionReference,
    });
    return res.data.data.payment;
  },
};

// ── Reports ───────────────────────────────────────────────────────────────────

export type ReportPeriod = "daily" | "weekly" | "monthly" | "yearly";

export const reportsApi = {
  generate: async (period: ReportPeriod, date?: string) => {
    const res = await api.get<{ data: { report: unknown } }>(`/reports/${period}`, {
      params: date ? { date } : undefined,
    });
    return res.data.data.report;
  },
};

// ── Users (admin management) ──────────────────────────────────────────────────

export type ApiUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  phone?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
};

export const usersApi = {
  list: async (): Promise<ApiUser[]> => {
    const res = await api.get<{ data: { users: ApiUser[] } }>("/users");
    return res.data.data.users ?? [];
  },

  update: async (id: string, data: Record<string, unknown>): Promise<ApiUser> => {
    const res = await api.patch<{ data: { user: ApiUser } }>(`/users/${id}`, data);
    return res.data.data.user;
  },

  deactivate: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}`);
  },
};

export type ApiNews = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  category: string;
  status: string;
  featuredImage?: string;
  tags?: string[];
  publishedAt?: string;
  author?: { firstName: string; lastName: string };
  createdAt: string;
};

export const newsApi = {
  list: async (params?: Record<string, unknown>) => {
    const res = await api.get<{
      success: boolean;
      data: ApiNews[];
      pagination: unknown;
    }>("/news", { params });
    return res.data;
  },

  getBySlug: async (slug: string): Promise<ApiNews> => {
    const res = await api.get<{ data: { article: ApiNews } }>(`/news/slug/${slug}`);
    return res.data.data.article;
  },

  create: async (data: Record<string, unknown>): Promise<ApiNews> => {
    const res = await api.post<{ data: { article: ApiNews } }>("/news", data);
    return res.data.data.article;
  },

  update: async (id: string, data: Record<string, unknown>): Promise<ApiNews> => {
    const res = await api.patch<{ data: { article: ApiNews } }>(`/news/${id}`, data);
    return res.data.data.article;
  },

  updateStatus: async (id: string, status: string): Promise<ApiNews> => {
    const res = await api.patch<{ data: { article: ApiNews } }>(`/news/${id}/status`, { status });
    return res.data.data.article;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/news/${id}`);
  },
};

// ── Settings ──────────────────────────────────────────────────────────────────

export type ApiSettings = {
  id: string;
  depositPercentage: number;
  premiumDeliveryFee: number;
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  notifications: {
    booking: boolean;
    payment: boolean;
    cancellation: boolean;
    whatsapp: boolean;
  };
};

export const settingsApi = {
  get: async (): Promise<ApiSettings> => {
    const res = await api.get<{ data: { settings: ApiSettings } }>("/settings");
    return res.data.data.settings;
  },
  update: async (data: Partial<Omit<ApiSettings, "id">>): Promise<ApiSettings> => {
    const res = await api.patch<{ data: { settings: ApiSettings } }>("/settings", data);
    return res.data.data.settings;
  },
};

// ── Car Sales (public) ────────────────────────────────────────────────────────

export type ApiCarSale = {
  id: string;
  brand: string;
  model?: string;
  vehicleModel?: string;
  year: number;
  price: number;
  mileage?: number;
  transmission: string;
  fuelType: string;
  engine?: string;
  color?: string;
  seats?: number;
  doors?: number;
  category?: string;
  categoryId?: string;
  location: string;
  description?: string;
  images: Array<{ url: string; publicId: string; isPrimary: boolean }>;
  status: string;
  featured: boolean;
  listingType: "sale";
  isActive: boolean;
  primaryImage: string | null;
  displayName: string;
  createdAt: string;
};

export type ApiSaleCategory = {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  createdAt: string;
};

export type CarSaleListResponse = {
  success: boolean;
  message: string;
  data: ApiCarSale[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
};

export const carSalesApi = {
  list: async (params?: Record<string, unknown>): Promise<CarSaleListResponse> => {
    const res = await api.get<CarSaleListResponse>("/car-sales", { params });
    return res.data;
  },

  getById: async (id: string): Promise<ApiCarSale> => {
    const res = await api.get<{ data: { listing: ApiCarSale } }>(`/car-sales/${id}`);
    return res.data.data.listing;
  },

  create: async (data: Record<string, unknown>): Promise<ApiCarSale> => {
    const res = await api.post<{ data: { listing: ApiCarSale } }>("/car-sales", data);
    return res.data.data.listing;
  },

  update: async (id: string, data: Record<string, unknown>): Promise<ApiCarSale> => {
    const res = await api.patch<{ data: { listing: ApiCarSale } }>(`/car-sales/${id}`, data);
    return res.data.data.listing;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/car-sales/${id}`);
  },

  uploadImages: async (id: string, files: File[]): Promise<ApiCarSale> => {
    const form = new FormData();
    files.forEach((f) => form.append("images", f));
    const res = await api.post<{ data: { listing: ApiCarSale } }>(`/car-sales/${id}/images`, form);
    return res.data.data.listing;
  },

  setPrimaryImage: async (id: string, publicId: string): Promise<ApiCarSale> => {
    const res = await api.patch<{ data: { listing: ApiCarSale } }>(
      `/car-sales/${id}/images/${encodeURIComponent(publicId)}/primary`,
    );
    return res.data.data.listing;
  },
};

export const saleCategoriesApi = {
  list: async (): Promise<ApiSaleCategory[]> => {
    const res = await api.get<{ data: { categories: ApiSaleCategory[] } }>("/sale-categories");
    return res.data.data.categories ?? [];
  },

  create: async (data: Pick<ApiSaleCategory, "name" | "description">): Promise<ApiSaleCategory> => {
    const res = await api.post<{ data: { category: ApiSaleCategory } }>("/sale-categories", data);
    return res.data.data.category;
  },

  update: async (id: string, data: Partial<Pick<ApiSaleCategory, "name" | "description" | "isActive">>): Promise<ApiSaleCategory> => {
    const res = await api.patch<{ data: { category: ApiSaleCategory } }>(`/sale-categories/${id}`, data);
    return res.data.data.category;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/sale-categories/${id}`);
  },
};
