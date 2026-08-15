import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeading, Pill, formatRWF } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { bookingsApi, type ApiBooking } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/calendar")({
  head: () => ({
    meta: [
      { title: "Booking calendar — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CalendarPage,
});

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STATUS_DOT: Record<string, string> = {
  confirmed: "bg-emerald-500",
  active: "bg-sky-500",
  pending: "bg-amber-500",
  cancelled: "bg-red-500",
  completed: "bg-foreground/40",
};

function toISO(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function customerName(b: ApiBooking) {
  if (typeof b.customer === "object" && b.customer) {
    const c = b.customer as { firstName?: string; lastName?: string };
    return `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim();
  }
  return "—";
}
function vehicleName(b: ApiBooking) {
  if (typeof b.vehicle === "object" && b.vehicle) {
    const v = b.vehicle as { brand?: string; vehicleModel?: string; model?: string };
    return `${v.brand ?? ""} ${v.vehicleModel ?? v.model ?? ""}`.trim();
  }
  return "—";
}

function CalendarPage() {
  const today = new Date();
  const [ref, setRef] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selectedDay, setSelectedDay] = useState<string | null>(toISO(today.getFullYear(), today.getMonth(), today.getDate()));

  // Fetch all bookings for this month (non-cancelled)
  const monthStart = new Date(Date.UTC(ref.y, ref.m, 1)).toISOString();
  const monthEnd = new Date(Date.UTC(ref.y, ref.m + 1, 0, 23, 59, 59)).toISOString();

  const { data, isLoading } = useQuery({
    queryKey: ["bookings", "calendar", ref.y, ref.m],
    queryFn: () =>
      bookingsApi.list({
        startDate: monthStart,
        endDate: monthEnd,
        limit: 200,
      }),
    staleTime: 60_000,
  });

  const bookings = data?.data ?? [];

  // Build day → events map (pickups + returns)
  const byDay = useMemo(() => {
    const map = new Map<string, { booking: ApiBooking; kind: "pickup" | "return" }[]>();
    for (const b of bookings) {
      if (b.status === "cancelled") continue;
      const pickupISO = new Date(b.startDate).toISOString().slice(0, 10);
      const returnISO = new Date(b.endDate).toISOString().slice(0, 10);
      for (const [date, kind] of [[pickupISO, "pickup"], [returnISO, "return"]] as const) {
        const list = map.get(date) ?? [];
        list.push({ booking: b, kind });
        map.set(date, list);
      }
    }
    return map;
  }, [bookings]);

  const first = new Date(Date.UTC(ref.y, ref.m, 1));
  const daysInMonth = new Date(Date.UTC(ref.y, ref.m + 1, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const todayISO = toISO(today.getFullYear(), today.getMonth(), today.getDate());
  const dayEvents = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  const shift = (delta: number) => {
    setRef((r) => {
      const m = r.m + delta;
      return { y: r.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });
  };

  return (
    <div className="space-y-5">
      <PageHeading title="Booking calendar" description="Pickups and returns across the month." />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="gap-0 rounded-2xl border-border/70 p-0 shadow-card">
          <div className="flex items-center justify-between border-b border-border/70 p-4">
            <p className="text-lg font-bold">{monthLabel}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" className="rounded-xl" onClick={() => shift(-1)}>
                <ChevronLeft className="size-4" />
              </Button>
              <Button variant="outline" size="icon" className="rounded-xl" onClick={() => shift(1)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-border/70 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {DOW.map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>

          {isLoading ? (
            <div className="p-4"><Skeleton className="h-64 rounded-xl" /></div>
          ) : (
            <div className="grid grid-cols-7">
              {cells.map((d, i) => {
                if (d === null) return <div key={`e${i}`} className="min-h-24 border-b border-r border-border/40" />;
                const date = toISO(ref.y, ref.m, d);
                const events = byDay.get(date) ?? [];
                const isToday = date === todayISO;
                return (
                  <button
                    key={date} type="button"
                    onClick={() => setSelectedDay(date)}
                    className={cn(
                      "min-h-24 border-b border-r border-border/40 p-2 text-left transition-colors hover:bg-surface",
                      selectedDay === date && "bg-surface",
                    )}
                  >
                    <span className={cn(
                      "inline-flex size-6 items-center justify-center rounded-full text-xs font-bold",
                      isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                    )}>
                      {d}
                    </span>
                    <span className="mt-1 flex flex-col gap-1">
                      {events.slice(0, 3).map((e, j) => (
                        <span key={j} className="flex items-center gap-1 truncate text-[10px] font-semibold">
                          <span className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[e.booking.status] ?? "bg-muted")} />
                          <span className="truncate">
                            {e.kind === "pickup" ? "↑" : "↓"} {customerName(e.booking).split(" ")[0]}
                          </span>
                        </span>
                      ))}
                      {events.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">+{events.length - 3} more</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Day detail panel */}
        <Card className="gap-0 rounded-2xl border-border/70 p-0 shadow-card">
          <div className="border-b border-border/70 p-4">
            <p className="text-sm font-bold">{selectedDay ?? "Select a day"}</p>
            <p className="text-xs text-muted-foreground">
              {dayEvents.length} {dayEvents.length === 1 ? "movement" : "movements"}
            </p>
          </div>
          {dayEvents.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">Nothing scheduled for this day.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {dayEvents.map((e, i) => (
                <li key={i} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to="/admin/bookings/$code"
                      params={{ code: e.booking.bookingCode }}
                      className="font-semibold hover:text-primary hover:underline"
                    >
                      {e.booking.bookingCode}
                    </Link>
                    <Pill tone={e.kind === "pickup" ? "green" : "blue"}>{e.kind}</Pill>
                  </div>
                  <p className="mt-1 text-sm">{customerName(e.booking)}</p>
                  <p className="text-sm text-muted-foreground">
                    {vehicleName(e.booking)}{" "}
                    {e.kind === "pickup" && e.booking.pickupTime ? `· ${e.booking.pickupTime}` : ""}
                    {e.kind === "return" && e.booking.returnTime ? `· ${e.booking.returnTime}` : ""}
                    {e.booking.pickupLocation ? ` · ${e.booking.pickupLocation}` : ""}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{formatRWF(e.booking.cost.totalCost)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
