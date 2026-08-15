/**
 * React Query hooks for payments.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentsApi } from "../lib/api";

export const paymentKeys = {
  all: ["payments"] as const,
  lists: () => [...paymentKeys.all, "list"] as const,
  list: (params: Record<string, unknown>) => [...paymentKeys.lists(), params] as const,
};

export function usePayments(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: paymentKeys.list(params ?? {}),
    queryFn: () => paymentsApi.list(params),
    staleTime: 30 * 1000,
  });
}

export function useInitiatePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: paymentsApi.initiate,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: paymentKeys.lists() });
    },
  });
}

export function useVerifyPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ref: string) => paymentsApi.verify(ref),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: paymentKeys.lists() });
    },
  });
}
