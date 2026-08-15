import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, CarFront, CircleDollarSign, KeyRound, TrendingUp, UserPlus, Undo2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStatusPill, PageHeading, StatCard, formatRWF } from "@/components/admin/ui";
import { vehiclesApi, bookingsApi } from "@/lib/api";
import { formatRWFShort } from "@/data/admin";

export const Route = createFileRoute("/_admin/admin/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  // ── Fetch report data ──
  // Simplified: only fetch daily booking stats and monthly revenue, not full reports
  const { data: bookingsData, isLoading: bookingsLoading } = useQuery({
    queryKey: ["bookings", "recent"],
    queryFn: () => bookingsApi.list({ limit: 5, sort: "createdAt", order: "desc" }),
    staleTime: 30 * 1000,
  });

  // ── Fleet overview ──
  const { data: vehiclesData } = useQuery({
    queryKey: ["vehicles", "admin-list"],
    queryFn: () => vehiclesApi.list({ limit: 100 }),
    staleTime: 60 * 1000,
  });

  const isLoading = bookingsLoading;

  const recentBookings = bookingsData?.data ?? [];
  const vehicles = vehiclesData?.data ?? [];

  // Simple stats from current data instead of API reports
  const today = new Date().toISOString().split("T")[0];
  const todaysBookings = recentBookings.filter(b => b.createdAt?.startsWith(today)) ?? [];
  const availableVehicles = vehicles.filter((v) => v.status === "available").length;
  const onRental = vehicles.filter((v) => v.status === "active_rental").length;

  const cards = [
    {
      label: "Today's bookings",
      value: todaysBookings.length,
      icon: CalendarCheck,
      tone: "blue" as const,
      hint: "Created today",
    },
    {
      label: "Confirmed today",
      value: todaysBookings.filter(b => b.status === "confirmed").length,
      icon: KeyRound,
      tone: "green" as const,
      hint: "Confirmed bookings",
    },
    {
      label: "Completed today",
      value: todaysBookings.filter(b => b.status === "completed").length,
      icon: Undo2,
      tone: "amber" as const,
      hint: "Vehicles returned",
    },
    {
      label: "Available vehicles",
      value: availableVehicles,
      icon: CarFront,
      tone: "green" as const,
      hint: `${vehicles.length} in fleet`,
    },
    {
      label: "On rental",
      value: onRental,
      icon: CarFront,
      tone: "blue" as const,
      hint: "On the road now",
    },
    {
      label: "Cancelled today",
      value: todaysBookings.filter(b => b.status === "cancelled").length,
      icon: CircleDollarSign,
      tone: "red" as const,
      hint: "Cancelled bookings",
    },
    {
      label: "Monthly revenue",
      value: "View in Reports",
      icon: TrendingUp,
      tone: "gold" as const,
      hint: "See detailed reports",
    },
    {
      label: "New customers",
      value: "0",
      icon: UserPlus,
      tone: "slate" as const,
      hint: "Today",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeading title="Dashboard" description="Everything happening across the fleet today." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <StatCard key={c.label} {...c} />
        ))}
      </div>

      {/* Recent bookings */}
      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
        <div className="flex items-center justify-between border-b border-border/70 px-5 py-4">
          <h2 className="text-sm font-bold">Latest reservations</h2>
          <Link to="/admin/bookings" className="text-xs font-semibold text-primary hover:underline">
            View all
          </Link>
        </div>
        <ul className="divide-y divide-border/60">
          {recentBookings.length === 0 && (
            <li className="px-5 py-4 text-sm text-muted-foreground">No bookings yet.</li>
          )}
          {recentBookings.map((b) => {
            const name = typeof b.customer === "object" && b.customer
              ? `${(b.customer as { firstName?: string }).firstName ?? ""} ${(b.customer as { lastName?: string }).lastName ?? ""}`.trim()
              : "—";
            const vName = typeof b.vehicle === "object" && b.vehicle
              ? `${(b.vehicle as { brand?: string }).brand ?? ""} ${(b.vehicle as { vehicleModel?: string; model?: string }).vehicleModel ?? (b.vehicle as { model?: string }).model ?? ""}`.trim()
              : "—";
            return (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {b.bookingCode} · {name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {vName} · {b.pickupLocation} · {new Date(b.startDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold">{formatRWF(b.cost.totalCost)}</span>
                  <BookingStatusPill status={b.status as "confirmed" | "active" | "pending" | "cancelled" | "completed"} />
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Link to Reports for charts */}
      <Card className="rounded-2xl border-border/70 p-5 shadow-card">
        <p className="text-sm text-muted-foreground">
          For detailed revenue charts and analytics, <Link to="/admin/reports" className="font-semibold text-primary hover:underline">view the Reports page</Link>.
        </p>
      </Card>
    </div>
  );
}
