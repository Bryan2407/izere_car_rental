import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { BookingStatus, PaymentStatus, VehicleStatus } from "@/data/admin";

export function formatRWF(amount: number): string {
  return `${new Intl.NumberFormat("en-US").format(Math.round(amount))} RWF`;
}

const TONES = {
  green: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  blue: "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  amber: "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300",
  red: "bg-red-500/12 text-red-700 ring-red-500/25 dark:text-red-300",
  slate: "bg-foreground/8 text-muted-foreground ring-foreground/15",
  gold: "bg-gold/15 text-gold-foreground ring-gold/40",
} as const;

export type Tone = keyof typeof TONES;

export function Pill({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

const BOOKING_TONE: Record<BookingStatus, Tone> = {
  confirmed: "green",
  active: "blue",
  pending: "amber",
  cancelled: "red",
  completed: "slate",
};

export function BookingStatusPill({ status }: { status: BookingStatus }) {
  return <Pill tone={BOOKING_TONE[status]}>{status}</Pill>;
}

const PAYMENT_TONE: Record<PaymentStatus, Tone> = {
  paid: "green",
  partial: "amber",
  unpaid: "red",
  refunded: "slate",
};

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  return <Pill tone={PAYMENT_TONE[status]}>{status}</Pill>;
}

const VEHICLE_TONE: Record<VehicleStatus, Tone> = {
  available: "green",
  rented: "blue",
  reserved: "amber",
  maintenance: "red",
};

export function VehicleStatusPill({ status }: { status: VehicleStatus }) {
  return <Pill tone={VEHICLE_TONE[status]}>{status}</Pill>;
}

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "slate",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: Tone;
}) {
  return (
    <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <span className={cn("rounded-xl p-2 ring-1 ring-inset", TONES[tone])}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center">
      <Icon className="size-8 text-muted-foreground" />
      <p className="mt-3 font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-6 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Simulates an API request so pages can show real loading states. */
export function useFakeLoading(ms = 550) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return loading;
}
