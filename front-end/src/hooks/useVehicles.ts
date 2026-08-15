/**
 * React Query hooks for vehicles — public and admin.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { vehiclesApi, availabilityApi, type ApiVehicle } from "../lib/api";

// ── Query keys ────────────────────────────────────────────────────────────────
export const vehicleKeys = {
  all: ["vehicles"] as const,
  lists: () => [...vehicleKeys.all, "list"] as const,
  list: (params: Record<string, unknown>) => [...vehicleKeys.lists(), params] as const,
  detail: (id: string) => [...vehicleKeys.all, "detail", id] as const,
  available: (start: string, end: string) =>
    [...vehicleKeys.all, "available", start, end] as const,
};

// ── Public: list all active vehicles ─────────────────────────────────────────
export function useVehicles(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: vehicleKeys.list(params ?? {}),
    queryFn: () => vehiclesApi.list(params),
    staleTime: 2 * 60 * 1000, // 2 min
  });
}

// ── Public: available vehicles for a date range ───────────────────────────────
export function useAvailableVehicles(
  startDate: Date | null,
  endDate: Date | null,
  filters?: { rentalType?: string },
) {
  return useQuery({
    queryKey: vehicleKeys.available(
      startDate?.toISOString() ?? "",
      endDate?.toISOString() ?? "",
    ),
    queryFn: () =>
      availabilityApi.getAvailable(startDate!, endDate!, {
        rentalType: filters?.rentalType,
      }),
    enabled: startDate !== null && endDate !== null && endDate > startDate,
    staleTime: 60 * 1000,
  });
}

// ── Admin: single vehicle ─────────────────────────────────────────────────────
export function useVehicle(id: string) {
  return useQuery({
    queryKey: vehicleKeys.detail(id),
    queryFn: () => vehiclesApi.getById(id),
    enabled: !!id,
  });
}

// ── Admin: update status ──────────────────────────────────────────────────────
export function useUpdateVehicleStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      vehiclesApi.updateStatus(id, status),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: vehicleKeys.lists() });
      qc.setQueryData(vehicleKeys.detail(updated.id), updated);
    },
  });
}

// ── Admin: delete vehicle ─────────────────────────────────────────────────────
export function useDeleteVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => vehiclesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: vehicleKeys.lists() });
    },
  });
}

// ── Admin: update vehicle ─────────────────────────────────────────────────────
export function useUpdateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      vehiclesApi.update(id, data),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: vehicleKeys.lists() });
      qc.setQueryData(vehicleKeys.detail(updated.id), updated);
    },
  });
}
