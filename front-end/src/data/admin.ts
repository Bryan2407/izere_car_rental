/**
 * Mock data for the admin panel (frontend only).
 * PLACEHOLDER: replace every export here with real API calls once the backend
 * (database + auth + payments) is available. Shapes are intentionally close to
 * what the future API is expected to return.
 */
import { cars, type Car, type RentalType } from "@/data/cars";
import { PICKUP_LOCATIONS } from "@/data/locations";

export type BookingStatus = "confirmed" | "active" | "pending" | "cancelled" | "completed";
export type PaymentStatus = "paid" | "partial" | "unpaid" | "refunded";

export type AdminBooking = {
  code: string;
  customerId: string;
  customer: string;
  phone: string;
  vehicleId: string;
  vehicle: string;
  city: string;
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  days: number;
  total: number;
  deposit: number;
  balance: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentDate: string | null;
  createdAt: string;
};

export type AdminCustomer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  rentals: number;
  spent: number;
  lastRental: string;
  status: "active" | "new" | "vip" | "blocked";
};

export type VehicleStatus = "available" | "rented" | "maintenance" | "reserved";

export type AdminVehicle = {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  fuel: string;
  transmission: string;
  seats: number;
  doors: number;
  pricePerDay: number;
  status: VehicleStatus;
  rentalType: RentalType;
  plate: string;
  images: string[];
  car: Car;
};

const BRANDS: Record<string, { brand: string; model: string; plate: string; status: VehicleStatus }> = {
  rav4: { brand: "Toyota", model: "RAV4", plate: "RAD 421 J", status: "available" },
  prado: { brand: "Toyota", model: "Land Cruiser Prado", plate: "RAC 118 K", status: "rented" },
  corolla: { brand: "Toyota", model: "Corolla", plate: "RAB 907 D", status: "available" },
  hiace: { brand: "Toyota", model: "Hiace", plate: "RAE 330 B", status: "reserved" },
  vitz: { brand: "Toyota", model: "Vitz", plate: "RAA 774 C", status: "maintenance" },
  hilux: { brand: "Toyota", model: "Hilux Double Cab", plate: "RAF 562 M", status: "available" },
};

export const adminVehicles: AdminVehicle[] = cars.map((car) => {
  const meta = BRANDS[car.id]!;
  return {
    id: car.id,
    name: car.name,
    brand: meta.brand,
    model: meta.model,
    year: car.year,
    fuel: car.fuel.en,
    transmission: car.transmission.en,
    seats: car.seats,
    doors: car.doors,
    pricePerDay: car.pricePerDay,
    status: meta.status,
    rentalType: car.rentalType,
    plate: meta.plate,
    images: car.images,
    car,
  };
});

export const adminCustomers: AdminCustomer[] = [
  { id: "c1", name: "Jean Bosco Habimana", phone: "+250 788 214 553", email: "bosco@example.rw", rentals: 12, spent: 4_380_000, lastRental: "2026-08-01", status: "vip" },
  { id: "c2", name: "Alice Uwase", phone: "+250 782 664 019", email: "alice.uwase@example.rw", rentals: 5, spent: 1_120_000, lastRental: "2026-07-28", status: "active" },
  { id: "c3", name: "Eric Nshimiyimana", phone: "+250 788 903 771", email: "eric.n@example.rw", rentals: 2, spent: 340_000, lastRental: "2026-07-19", status: "active" },
  { id: "c4", name: "Claudine Mukamana", phone: "+250 785 442 118", email: "claudine@example.rw", rentals: 1, spent: 165_000, lastRental: "2026-08-02", status: "new" },
  { id: "c5", name: "Patrick Rugema", phone: "+250 789 336 204", email: "p.rugema@example.rw", rentals: 8, spent: 2_760_000, lastRental: "2026-07-30", status: "active" },
  { id: "c6", name: "Sandrine Ingabire", phone: "+250 783 118 990", email: "sandrine.i@example.rw", rentals: 3, spent: 615_000, lastRental: "2026-06-11", status: "active" },
  { id: "c7", name: "Olivier Kwizera", phone: "+250 787 550 331", email: "olivier.k@example.rw", rentals: 1, spent: 95_000, lastRental: "2026-05-04", status: "blocked" },
  { id: "c8", name: "Diane Umutoni", phone: "+250 781 209 448", email: "diane.u@example.rw", rentals: 4, spent: 890_000, lastRental: "2026-08-03", status: "new" },
];

const CITIES = PICKUP_LOCATIONS.map((l) => l.name);

function makeBooking(
  i: number,
  overrides: Partial<AdminBooking> & Pick<AdminBooking, "status" | "pickupDate" | "returnDate">,
): AdminBooking {
  const customer = adminCustomers[i % adminCustomers.length]!;
  const vehicle = adminVehicles[i % adminVehicles.length]!;
  const days = Math.max(
    1,
    Math.round(
      (new Date(overrides.returnDate).getTime() - new Date(overrides.pickupDate).getTime()) / 86_400_000,
    ),
  );
  const total = vehicle.pricePerDay * days;
  const deposit = Math.round(total * 0.2);
  return {
    code: `IZC-${(1000 + i * 37).toString(36).toUpperCase()}${i}`,
    customerId: customer.id,
    customer: customer.name,
    phone: customer.phone,
    vehicleId: vehicle.id,
    vehicle: vehicle.name,
    city: CITIES[i % CITIES.length]!,
    pickupTime: ["08:00", "09:30", "11:00", "14:00", "16:30"][i % 5]!,
    returnTime: ["10:00", "12:30", "15:00", "17:00", "18:30"][i % 5]!,
    days,
    total,
    deposit,
    balance: total - deposit,
    paymentStatus: overrides.status === "completed" ? "paid" : overrides.status === "pending" ? "unpaid" : "partial",
    paymentDate: overrides.status === "pending" ? null : overrides.pickupDate,
    createdAt: overrides.pickupDate,
    ...overrides,
  };
}

const RAW: Array<Pick<AdminBooking, "status" | "pickupDate" | "returnDate">> = [
  { status: "active", pickupDate: "2026-08-01", returnDate: "2026-08-06" },
  { status: "confirmed", pickupDate: "2026-08-03", returnDate: "2026-08-08" },
  { status: "pending", pickupDate: "2026-08-03", returnDate: "2026-08-05" },
  { status: "confirmed", pickupDate: "2026-08-04", returnDate: "2026-08-11" },
  { status: "completed", pickupDate: "2026-07-20", returnDate: "2026-07-26" },
  { status: "cancelled", pickupDate: "2026-07-22", returnDate: "2026-07-24" },
  { status: "active", pickupDate: "2026-07-31", returnDate: "2026-08-03" },
  { status: "completed", pickupDate: "2026-07-10", returnDate: "2026-07-15" },
  { status: "confirmed", pickupDate: "2026-08-05", returnDate: "2026-08-09" },
  { status: "pending", pickupDate: "2026-08-06", returnDate: "2026-08-10" },
  { status: "completed", pickupDate: "2026-06-28", returnDate: "2026-07-02" },
  { status: "confirmed", pickupDate: "2026-08-07", returnDate: "2026-08-12" },
  { status: "active", pickupDate: "2026-08-02", returnDate: "2026-08-04" },
  { status: "completed", pickupDate: "2026-06-15", returnDate: "2026-06-20" },
  { status: "cancelled", pickupDate: "2026-08-08", returnDate: "2026-08-10" },
  { status: "confirmed", pickupDate: "2026-08-09", returnDate: "2026-08-14" },
];

export const adminBookings: AdminBooking[] = RAW.map((r, i) => makeBooking(i, r));

export const TODAY = "2026-08-03";

export const revenueSeries = [
  { month: "Jan", revenue: 6_200_000, bookings: 34 },
  { month: "Feb", revenue: 5_400_000, bookings: 29 },
  { month: "Mar", revenue: 7_150_000, bookings: 38 },
  { month: "Apr", revenue: 8_300_000, bookings: 44 },
  { month: "May", revenue: 7_800_000, bookings: 41 },
  { month: "Jun", revenue: 9_450_000, bookings: 52 },
  { month: "Jul", revenue: 10_120_000, bookings: 57 },
  { month: "Aug", revenue: 4_310_000, bookings: 23 },
];

export const popularVehicles = adminVehicles
  .map((v, i) => ({ ...v, rentals: [42, 38, 31, 24, 19, 12][i] ?? 10 }))
  .sort((a, b) => b.rentals - a.rentals);

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Manager" | "Staff";
  lastActive: string;
  active: boolean;
};

export const adminUsers: AdminUser[] = [
  { id: "u1", name: "Izere Admin", email: "mpanobryan7@gmail.com", role: "Super Admin", lastActive: "2026-08-03 09:40", active: true },
  { id: "u2", name: "Yvette Mukeshimana", email: "yvette@izerecarrental.rw", role: "Manager", lastActive: "2026-08-03 08:12", active: true },
  { id: "u3", name: "Fabrice Niyonzima", email: "fabrice@izerecarrental.rw", role: "Staff", lastActive: "2026-08-02 17:55", active: true },
  { id: "u4", name: "Grace Iradukunda", email: "grace@izerecarrental.rw", role: "Staff", lastActive: "2026-07-29 12:03", active: false },
];

export const rolePermissions: { permission: string; roles: Record<AdminUser["role"], boolean> }[] = [
  { permission: "View dashboard", roles: { "Super Admin": true, Manager: true, Staff: true } },
  { permission: "Manage reservations", roles: { "Super Admin": true, Manager: true, Staff: true } },
  { permission: "Manage vehicles", roles: { "Super Admin": true, Manager: true, Staff: false } },
  { permission: "Manage customers", roles: { "Super Admin": true, Manager: true, Staff: false } },
  { permission: "Record payments", roles: { "Super Admin": true, Manager: true, Staff: true } },
  { permission: "Publish news", roles: { "Super Admin": true, Manager: true, Staff: false } },
  { permission: "View reports", roles: { "Super Admin": true, Manager: true, Staff: false } },
  { permission: "Manage users & settings", roles: { "Super Admin": true, Manager: false, Staff: false } },
];

export type NewsPost = {
  id: string;
  title: string;
  category: "News" | "Promotion" | "Discount" | "New Vehicle";
  status: "published" | "draft";
  date: string;
  excerpt: string;
};

export const newsPosts: NewsPost[] = [
  { id: "n1", title: "Free delivery in Kigali all August", category: "Promotion", status: "published", date: "2026-08-01", excerpt: "Book any vehicle for 3+ days and get free delivery inside Kigali." },
  { id: "n2", title: "New Toyota RAV4 joins the fleet", category: "New Vehicle", status: "published", date: "2026-07-24", excerpt: "A 2021 RAV4 with all-wheel drive is now available for self-drive rentals." },
  { id: "n3", title: "15% off weekly rentals", category: "Discount", status: "draft", date: "2026-07-18", excerpt: "Rent for 7 days or more and receive 15% off the rental cost." },
  { id: "n4", title: "Office hours update", category: "News", status: "published", date: "2026-07-02", excerpt: "Our Kigali office now opens at 07:00 from Monday to Saturday." },
];

export type AdminNotification = {
  id: string;
  type: "New Booking" | "Vehicle Returned" | "Payment Received" | "Booking Cancelled" | "New Customer";
  message: string;
  time: string;
  unread: boolean;
};

export const notifications: AdminNotification[] = [
  { id: "no1", type: "New Booking", message: "Diane Umutoni booked the Toyota RAV4 for 4 days.", time: "12 min ago", unread: true },
  { id: "no2", type: "Payment Received", message: "Deposit of 49,000 RWF received for IZC-2W7A.", time: "48 min ago", unread: true },
  { id: "no3", type: "Vehicle Returned", message: "Toyota Hiace returned at Kigali office.", time: "2 h ago", unread: true },
  { id: "no4", type: "Booking Cancelled", message: "Booking IZC-8ND5 was cancelled by the customer.", time: "5 h ago", unread: false },
  { id: "no5", type: "New Customer", message: "Claudine Mukamana created an account.", time: "Yesterday", unread: false },
];

export type MaintenanceRecord = { id: string; date: string; type: string; cost: number; garage: string };

export const maintenanceByVehicle: Record<string, MaintenanceRecord[]> = {
  rav4: [
    { id: "m1", date: "2026-06-12", type: "Oil & filter service", cost: 85_000, garage: "Kigali Auto Care" },
    { id: "m2", date: "2026-03-04", type: "Brake pads replacement", cost: 160_000, garage: "Toyota Rwanda" },
  ],
  prado: [{ id: "m3", date: "2026-07-01", type: "Full service", cost: 320_000, garage: "Toyota Rwanda" }],
  vitz: [{ id: "m4", date: "2026-08-01", type: "Gearbox inspection", cost: 240_000, garage: "Kigali Auto Care" }],
};

export function formatRWFShort(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M RWF`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}K RWF`;
  return `${amount} RWF`;
}
