import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CalendarDays, Car, Download, TrendingUp, Wallet } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeading, StatCard, formatRWF } from "@/components/admin/ui";
import { reportsApi, vehiclesApi, type ReportPeriod } from "@/lib/api";
import { formatRWFShort } from "@/data/admin"; // utility function only

export const Route = createFileRoute("/_admin/admin/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReportsPage,
});

const STATUS_COLORS: Record<string, string> = {
  confirmed: "#10b981",
  active: "#0ea5e9",
  pending: "#f59e0b",
  cancelled: "#ef4444",
  completed: "#64748b",
};

const PERIOD_LABEL: Record<ReportPeriod, string> = {
  daily: "Today",
  weekly: "This week",
  monthly: "This month",
  yearly: "This year",
};

function ReportsPage() {
  const [period, setPeriod] = useState<ReportPeriod>("monthly");

  const { data: reportRaw, isLoading } = useQuery({
    queryKey: ["reports", period],
    queryFn: () => reportsApi.generate(period),
    staleTime: 2 * 60_000,
  });

  const { data: vehiclesData } = useQuery({
    queryKey: ["vehicles", "admin-list"],
    queryFn: () => vehiclesApi.list({ limit: 100 }),
    staleTime: 60_000,
  });

  const report = reportRaw as {
    bookings?: { total: number; confirmed: number; completed: number; cancelled: number; cancellationRate: string };
    revenue?: { total: number; currency: string; totalPayments: number; averagePerBooking: number };
    customers?: { new: number; total: number };
    vehicles?: { total: number; byStatus: Record<string, number> };
    topVehicles?: Array<{ bookingCount: number; vehicle: { brand: string; vehicleModel?: string; model?: string; plateNumber: string } }>;
    label?: string;
  } | undefined;

  const vehicles = vehiclesData?.data ?? [];

  const revenue = report?.revenue?.total ?? 0;
  const totalBookings = report?.bookings?.total ?? 0;
  const completedBookings = report?.bookings?.completed ?? 0;
  const avg = report?.revenue?.averagePerBooking ?? 0;

  // Build status pie data from report
  const statusData = report?.bookings
    ? [
        { name: "confirmed", value: report.bookings.confirmed },
        { name: "completed", value: report.bookings.completed },
        { name: "cancelled", value: report.bookings.cancelled },
        { name: "pending", value: Math.max(0, totalBookings - report.bookings.confirmed - report.bookings.completed - report.bookings.cancelled) },
      ].filter((d) => d.value > 0)
    : [];

  // Revenue bar chart — single bar for selected period
  const revenueBar = [{ period: PERIOD_LABEL[period], revenue }];

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-60 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Reports"
        description={report?.label ?? "Revenue, fleet performance and booking analytics."}
        action={
          <div className="flex gap-2">
            <Select value={period} onValueChange={(v) => setPeriod(v as ReportPeriod)}>
              <SelectTrigger className="h-10 w-40 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(["daily", "weekly", "monthly", "yearly"] as ReportPeriod[]).map((p) => (
                  <SelectItem key={p} value={p} className="capitalize">{PERIOD_LABEL[p]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => toast.info("Report export will be available soon.")}
            >
              <Download className="size-4" /> Export
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={formatRWFShort(revenue)} icon={Wallet} tone="green" />
        <StatCard label="Bookings" value={totalBookings} icon={CalendarDays} tone="blue" />
        <StatCard label="Avg booking value" value={formatRWFShort(avg)} icon={TrendingUp} tone="gold" />
        <StatCard label="Fleet size" value={report?.vehicles?.total ?? vehicles.length} icon={Car} tone="slate" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Revenue bar */}
        <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
          <p className="text-sm font-bold">Revenue — {PERIOD_LABEL[period]}</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueBar}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" vertical={false} />
                <XAxis dataKey="period" tickLine={false} axisLine={false} className="text-xs" />
                <YAxis tickFormatter={(v) => formatRWFShort(Number(v))} tickLine={false} axisLine={false} width={80} className="text-xs" />
                <Tooltip formatter={(v) => formatRWF(Number(v))} />
                <Bar dataKey="revenue" fill="var(--color-primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Status pie */}
        <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
          <p className="text-sm font-bold">Bookings by status</p>
          {statusData.length === 0 ? (
            <p className="mt-6 text-center text-sm text-muted-foreground">No booking data for this period.</p>
          ) : (
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {statusData.map((d) => (
                      <Cell key={d.name} fill={STATUS_COLORS[d.name] ?? "#94a3b8"} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Top vehicles */}
      {report?.topVehicles && report.topVehicles.length > 0 && (
        <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
          <div className="border-b border-border/70 p-4">
            <p className="text-sm font-bold">Top vehicles</p>
            <p className="text-xs text-muted-foreground">Most booked vehicles in the selected period.</p>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Plate</TableHead>
                  <TableHead className="text-right">Bookings</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.topVehicles.map((v, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-semibold">
                      {v.vehicle.brand} {v.vehicle.vehicleModel ?? v.vehicle.model ?? ""}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{v.vehicle.plateNumber}</TableCell>
                    <TableCell className="text-right">{v.bookingCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Fleet status overview */}
      {report?.vehicles?.byStatus && Object.keys(report.vehicles.byStatus).length > 0 && (
        <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
          <div className="border-b border-border/70 p-4">
            <p className="text-sm font-bold">Fleet status</p>
          </div>
          <div className="grid grid-cols-2 divide-x divide-y divide-border/60 sm:grid-cols-3 lg:grid-cols-5">
            {Object.entries(report.vehicles.byStatus).map(([status, count]) => (
              <div key={status} className="p-4 text-center">
                <p className="text-2xl font-extrabold">{count}</p>
                <p className="mt-1 text-xs capitalize text-muted-foreground">{status.replace("_", " ")}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
