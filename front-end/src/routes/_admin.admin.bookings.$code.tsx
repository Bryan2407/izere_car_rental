import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Ban, CheckCircle2, FileText, Loader2, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { BookingStatusPill, PageHeading, formatRWF } from "@/components/admin/ui";
import { RentalTypeBadge } from "@/components/RentalTypeBadge";
import { bookingsApi, type ApiBooking } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/bookings/$code")({
  head: () => ({ meta: [{ title: "Reservation details — Izere Car Rental Admin" }, { name: "robots", content: "noindex" }] }),
  component: BookingDetailPage,
});

// ── Helpers ──────────────────────────────────────────────────────────────────
function getCustomer(b: ApiBooking) {
  if (typeof b.customer === "object" && b.customer) return b.customer;
  return null;
}
function getVehicle(b: ApiBooking) {
  if (typeof b.vehicle === "object" && b.vehicle) return b.vehicle;
  return null;
}

function BookingDetailPage() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: booking, isLoading, isError } = useQuery({
    queryKey: ["booking", "code", code],
    queryFn: () => bookingsApi.getByCode(code),
    retry: false,
  });

  const confirmMutation = useMutation({
    mutationFn: () => bookingsApi.confirm(booking!.id),
    onSuccess: () => { toast.success("Reservation confirmed."); qc.invalidateQueries({ queryKey: ["booking", "code", code] }); },
    onError: () => toast.error("Failed to confirm booking."),
  });

  const cancelMutation = useMutation({
    mutationFn: () => bookingsApi.cancel(booking!.id, "Cancelled by admin"),
    onSuccess: () => { toast.success("Reservation cancelled."); qc.invalidateQueries({ queryKey: ["booking", "code", code] }); },
    onError: () => toast.error("Failed to cancel booking."),
  });

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-10 w-40 rounded-xl" /><Skeleton className="h-64 rounded-2xl" /></div>;
  }

  if (isError || !booking) {
    return (
      <Card className="rounded-2xl p-10 text-center">
        <p className="font-semibold">Reservation not found</p>
        <Link to="/admin/bookings" className="mt-3 inline-block text-sm text-primary hover:underline">Back to reservations</Link>
      </Card>
    );
  }

  const customer = getCustomer(booking);
  const vehicle = getVehicle(booking);
  const isPending = booking.status === "pending";
  const isCancellable = booking.status !== "completed" && booking.status !== "cancelled";

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => navigate({ to: "/admin/bookings" })}>
        <ArrowLeft className="size-4" /> All reservations
      </Button>

      <PageHeading
        title={booking.bookingCode}
        description={`Created on ${new Date(booking.createdAt).toLocaleDateString()}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => toast.info("WhatsApp integration coming soon.")}>
              <MessageCircle className="size-4" /> WhatsApp
            </Button>
            <Button variant="outline" className="rounded-xl" onClick={() => toast.info("Contract PDF export coming soon.")}>
              <FileText className="size-4" /> Contract
            </Button>
            {isPending && (
              <Button className="rounded-xl" onClick={() => confirmMutation.mutate()} disabled={confirmMutation.isPending}>
                {confirmMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                Confirm
              </Button>
            )}
            {isCancellable && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="rounded-xl">
                    <Ban className="size-4" /> Cancel
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel this reservation?</AlertDialogTitle>
                    <AlertDialogDescription>The 20% deposit is non-refundable.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep it</AlertDialogCancel>
                    <AlertDialogAction onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}>
                      Cancel reservation
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <BookingStatusPill status={booking.status as "confirmed" | "active" | "pending" | "cancelled" | "completed"} />
            <RentalTypeBadge type={booking.rentalType === "with_driver" ? "with-driver" : "self-drive"} size="sm" />
          </div>
          <Separator className="my-5" />
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer" value={customer ? `${customer.firstName} ${customer.lastName}` : "—"} />
            <Field label="Phone" value={customer?.phone ?? "—"} icon={Phone} />
            <Field label="Vehicle" value={vehicle ? `${vehicle.brand} ${vehicle.vehicleModel ?? vehicle.model ?? ""}` : "—"} />
            <Field label="Pickup location" value={booking.pickupLocation} />
            <Field label="Start date" value={`${new Date(booking.startDate).toLocaleDateString()}${booking.pickupTime ? ` at ${booking.pickupTime}` : ""}`} />
            <Field label="End date" value={`${new Date(booking.endDate).toLocaleDateString()}${booking.returnTime ? ` at ${booking.returnTime}` : ""}`} />
            <Field label="Rental days" value={String(booking.cost.rentalDays)} />
            {booking.notes && <Field label="Notes" value={booking.notes} />}
          </dl>
        </Card>

        <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
          <h2 className="text-sm font-bold">Payment summary</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Daily rate" value={formatRWF(booking.cost.dailyPrice)} />
            <Row label="Rental cost" value={formatRWF(booking.cost.rentalCost)} />
            {booking.cost.deliveryFee > 0 && <Row label="Delivery fee" value={formatRWF(booking.cost.deliveryFee)} />}
            <Row label="Total" value={formatRWF(booking.cost.totalCost)} />
            <Row label="Deposit (20%)" value={formatRWF(booking.cost.deposit)} />
            <Separator />
            <Row label="Remaining balance" value={formatRWF(booking.cost.remainingBalance)} strong />
          </dl>
          <p className="mt-4 rounded-xl bg-surface p-3 text-xs text-muted-foreground">
            The 20% deposit is non-refundable. Remaining balance is collected at pickup.
          </p>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
        {Icon && <Icon className="size-4 text-muted-foreground" />}
        {value}
      </dd>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={strong ? "text-base font-extrabold" : "font-semibold"}>{value}</dd>
    </div>
  );
}
