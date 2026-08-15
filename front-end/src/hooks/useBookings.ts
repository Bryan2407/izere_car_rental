/**
 * React Query hooks for bookings.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingsApi } from "../lib/api";

export const bookingKeys = {
  all: ["bookings"] as const,
  lists: () => [...bookingKeys.all, "list"] as const,
  list: (params: Record<string, unknown>) => [...bookingKeys.lists(), params] as const,
  detail: (id: string) => [...bookingKeys.all, "detail", id] as const,
  byCode: (code: string) => [...bookingKeys.all, "code", code] as const,
};

export function useBookings(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: bookingKeys.list(params ?? {}),
    queryFn: () => bookingsApi.list(params),
    staleTime: 30 * 1000,
  });
}

export function useBookingByCode(code: string) {
  return useQuery({
    queryKey: bookingKeys.byCode(code),
    queryFn: () => bookingsApi.getByCode(code),
    enabled: code.length > 3,
    retry: false,
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: bookingsApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bookingKeys.lists() });
    },
  });
}

export function useConfirmBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingsApi.confirm(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bookingKeys.lists() });
    },
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      bookingsApi.cancel(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bookingKeys.lists() });
    },
  });
}

export function useCompleteBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingsApi.complete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: bookingKeys.lists() });
    },
  });
}
