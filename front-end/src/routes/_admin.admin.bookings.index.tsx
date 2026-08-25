import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarX2, Download, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  BookingStatusPill,
  EmptyState,
  PageHeading,
  TableSkeleton,
  formatRWF,
} from "@/components/admin/ui";
import { bookingsApi, type ApiBooking } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/bookings/")({
  head: () => ({
    meta: [
      { title: "Reservations — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BookingsPage,
});

type BookingStatus = "confirmed" | "active" | "pending" | "cancelled" | "completed";
const PAGE_SIZE = 10;
const STATUSES: (BookingStatus | "all")[] = ["all", "confirmed", "active", "pending", "cancelled", "completed"];

// Helper to safely extract populated fields
function customerName(b: ApiBooking): string {
  if (typeof b.customer === "object" && b.customer !== null) {
    return `${(b.customer as { firstName?: string }).firstName ?? ""} ${(b.customer as { lastName?: string }).lastName ?? ""}`.trim();
  }
  return "—";
}
function customerPhone(b: ApiBooking): string {
  if (typeof b.customer === "object" && b.customer !== null) {
    return (b.customer as { phone?: string }).phone ?? "—";
  }
  return "—";
}
function vehicleName(b: ApiBooking): string {
  if (typeof b.vehicle === "object" && b.vehicle !== null) {
    const v = b.vehicle as { brand?: string; vehicleModel?: string; model?: string };
    return `${v.brand ?? ""} ${v.vehicleModel ?? v.model ?? ""}`.trim();
  }
  return "—";
}

function BookingsPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<BookingStatus | "all">("all");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["bookings", "admin-list", { status, q, page }],
    queryFn: () =>
      bookingsApi.list({
        status: status === "all" ? undefined : status,
        page,
        limit: PAGE_SIZE,
      }),
    placeholderData: (prev) => prev,
  });

  const bookings = data?.data ?? [];
  const pagination = data?.pagination as
    | { total: number; page: number; limit: number; totalPages: number }
    | undefined;

  // Client-side text filter on top of server filter
  const filtered = q.trim()
    ? bookings.filter(
        (b) =>
          b.bookingCode.toLowerCase().includes(q.toLowerCase()) ||
          customerName(b).toLowerCase().includes(q.toLowerCase()) ||
          customerPhone(b).includes(q) ||
          vehicleName(b).toLowerCase().includes(q.toLowerCase()),
      )
    : bookings;

  return (
    <div className="space-y-5">
      <PageHeading
        title="Reservations"
        description={`${pagination?.total ?? 0} reservations`}
        action={
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => toast.info("Reservation export will be available soon.")}
          >
            <Download className="size-4" /> Export
          </Button>
        }
      />

      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/70 p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Search code, customer, phone or vehicle"
              className="h-10 rounded-xl pl-9"
            />
          </div>
          <Select value={status} onValueChange={(v) => { setStatus(v as BookingStatus | "all"); setPage(1); }}>
            <SelectTrigger className="h-10 w-44 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s === "all" ? "All statuses" : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} cols={8} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={CalendarX2} title="No reservations found" description="Try a different search or filter." />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Pickup</TableHead>
                  <TableHead>Return</TableHead>
                  <TableHead className="text-right">Days</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Deposit</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((b) => (
                  <TableRow key={b.id} className="cursor-pointer">
                    <TableCell className="font-semibold">
                      <Link
                        to="/admin/bookings/$code"
                        params={{ code: b.bookingCode }}
                        className="hover:text-primary hover:underline"
                      >
                        {b.bookingCode}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{customerName(b)}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{customerPhone(b)}</TableCell>
                    <TableCell className="whitespace-nowrap">{vehicleName(b)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {new Date(b.startDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {new Date(b.endDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">{b.cost.rentalDays}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">
                      {formatRWF(b.cost.totalCost)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {formatRWF(b.cost.deposit)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {formatRWF(b.cost.remainingBalance)}
                    </TableCell>
                    <TableCell>
                      <BookingStatusPill status={b.status as BookingStatus} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {!isLoading && (pagination?.totalPages ?? 0) > 1 && (
          <div className="flex items-center justify-between border-t border-border/70 px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Page {pagination?.page} of {pagination?.totalPages}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page === pagination?.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
