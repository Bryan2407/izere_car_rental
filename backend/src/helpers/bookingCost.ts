// ============================================================
// Booking Cost Calculator
// Centralizes all financial calculations to avoid duplication.
// ============================================================

import { IBookingCost } from '../interfaces';
import { DEPOSIT_PERCENTAGE } from '../constants';

// ---- City-based delivery fee rules ----

/**
 * Cities where NO extra delivery fee applies.
 * These are considered "base" locations.
 */
const FREE_DELIVERY_CITIES: string[] = ['kigali', 'musanze', 'rubavu'];

/**
 * Fixed delivery fee (RWF) for cities outside the free-delivery list.
 * Applies to: Huye, Rusizi, Karongi, Nyagatare, Rwamagana,
 *             Muhanga, Ngoma, Kayonza, and any other city.
 */
export const REMOTE_CITY_DELIVERY_FEE = 25_000;

/**
 * Returns the flat city-based delivery fee for a given pickup location.
 * The match is case-insensitive and ignores leading/trailing whitespace.
 *
 * - Kigali / Musanze / Rubavu  → 0 RWF
 * - All other cities           → 25,000 RWF
 */
export function getCityDeliveryFee(pickupLocation: string): number {
  const normalised = pickupLocation.trim().toLowerCase();
  const isFree = FREE_DELIVERY_CITIES.some((city) => normalised.includes(city));
  return isFree ? 0 : REMOTE_CITY_DELIVERY_FEE;
}

// ---- Calendar-day helper ----

/**
 * Calculates rental days based on calendar days, NOT hours.
 *
 * Rules:
 *   - A vehicle occupies the entire calendar day on both pickup and return dates.
 *   - Pickup 23 May 05:00 → Return 23 May 21:30 = 1 rental day (whole day 23)
 *   - Pickup 23 May → Return 25 May = 3 rental days (23, 24, 25)
 *   - Vehicle is only free again from 00:00 on the day AFTER the return date.
 *   - Minimum 1 day.
 *
 * Implementation: strip time component and compare calendar dates.
 */
export function calculateRentalDays(startDate: Date, endDate: Date): number {
  // Zero out the time to compare pure calendar dates
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.round((end.getTime() - start.getTime()) / msPerDay);

  // Same day = 1 day; different days = diffDays + 1 (inclusive of both days)
  // Pickup 23 May → Return 25 May: diff = 2 days → 2 + 1 = 3 rental days ✓
  // Pickup 23 May → Return 23 May: diff = 0 days → 0 + 1 = 1 rental day ✓
  return Math.max(1, diffDays + 1);
}

// ---- Cost input ----

interface CostInput {
  startDate: Date;
  endDate: Date;
  dailyPrice: number;
  rentalType: string;
  pickupLocation: string;   // required — drives city-based delivery fee
  deliveryFeeOverride?: number; // admin can override the calculated fee
}

/**
 * Calculates the full cost breakdown for a booking.
 *
 * Rental days: calendar-day based (see calculateRentalDays).
 *
 * Delivery fee logic:
 *   1. If `deliveryFeeOverride` is provided, use that value directly.
 *   2. Otherwise, delivery fee = city-based flat fee (0 or 25,000 RWF).
 *
 * Deposit is always 20% of the total cost (rentalCost + deliveryFee).
 */
export const calculateBookingCost = (input: CostInput): IBookingCost => {
  const { startDate, endDate, dailyPrice, pickupLocation, deliveryFeeOverride } = input;

  const rentalDays = calculateRentalDays(startDate, endDate);
  const rentalCost = parseFloat((rentalDays * dailyPrice).toFixed(2));

  // Delivery fee: override > city-based flat fee
  const deliveryFee =
    typeof deliveryFeeOverride !== 'undefined'
      ? deliveryFeeOverride
      : getCityDeliveryFee(pickupLocation);

  const totalCost = parseFloat((rentalCost + deliveryFee).toFixed(2));
  const deposit = parseFloat((totalCost * DEPOSIT_PERCENTAGE).toFixed(2));
  const remainingBalance = parseFloat((totalCost - deposit).toFixed(2));

  return {
    rentalDays,
    dailyPrice,
    rentalCost,
    deliveryFee,
    deposit,
    totalCost,
    remainingBalance,
  };
};
