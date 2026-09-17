import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Star, Wrench } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BookingStatusPill, PageHeading, VehicleStatusPill, formatRWF } from "@/components/admin/ui";
import { RentalTypeBadge } from "@/components/RentalTypeBadge";
import { bookingsApi, getApiErrorMessage, vehiclesApi } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/vehicles/$id")({
  head: () => ({ meta: [{ title: "Vehicle details — Izere Car Rental Admin" }, { name: "robots", content: "noindex" }] }),
  component: VehicleDetailPage,
});

function VehicleDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: vehicle, isLoading: vLoading } = useQuery({
    queryKey: ["vehicles", "detail", id],
    queryFn: () => vehiclesApi.getById(id),
    enabled: !!id,
  });

  const { data: bookingsData, isLoading: bLoading } = useQuery({
    queryKey: ["bookings", "by-vehicle", id],
    queryFn: () => bookingsApi.list({ vehicleId: id, limit: 20, sort: "createdAt", order: "desc" }),
    enabled: !!id,
  });

  const setPrimaryImage = useMutation({
    mutationFn: (publicId: string) => vehiclesApi.setPrimaryImage(id, publicId),
    onSuccess: (updated) => {
      qc.setQueryData(["vehicles", "detail", id], updated);
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Primary vehicle image updated.");
    },
    onError: (error: unknown) =>
      toast.error(getApiErrorMessage(error, "Failed to set the primary image.")),
  });

  if (vLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-40 rounded-xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (!vehicle) {
    return (
      <Card className="rounded-2xl p-10 text-center">
        <p className="font-semibold">Vehicle not found</p>
        <Link to="/admin/vehicles" className="mt-3 inline-block text-sm text-primary hover:underline">Back to vehicles</Link>
      </Card>
    );
  }

  const bookings = bookingsData?.data ?? [];
  const name = `${vehicle.brand} ${vehicle.vehicleModel ?? vehicle.model ?? ""}`;

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => navigate({ to: "/admin/vehicles" })}>
        <ArrowLeft className="size-4" /> All vehicles
      </Button>

      <PageHeading title={name} description={`${vehicle.plateNumber} · ${vehicle.year}`} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card lg:col-span-2">
          <div className="border-b border-border/70 px-5 py-4">
            <p className="text-sm font-bold">Vehicle images</p>
            <p className="text-xs text-muted-foreground">Choose which image is shown first to customers.</p>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {vehicle.images.length === 0 ? (
              <div className="col-span-full flex aspect-[16/9] items-center justify-center rounded-xl bg-surface text-sm text-muted-foreground">
                No images
              </div>
            ) : (
              vehicle.images.map((img, i) => (
                <figure key={img.publicId} className="overflow-hidden rounded-xl border border-border/70 bg-background">
                  <img
                    src={img.url}
                    alt={`${name} photo ${i + 1}`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <figcaption className="flex items-center justify-between gap-2 p-2">
                    {img.isPrimary ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                        <Star className="size-3 fill-current" /> Primary image
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Vehicle image</span>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant={img.isPrimary ? "soft" : "outline"}
                      disabled={img.isPrimary || setPrimaryImage.isPending}
                      onClick={() => setPrimaryImage.mutate(img.publicId)}
                    >
                      {setPrimaryImage.isPending && setPrimaryImage.variables === img.publicId ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Star />
                      )}
                      {img.isPrimary ? "Primary" : "Set primary"}
                    </Button>
                  </figcaption>
                </figure>
              ))
            )}
          </div>

          <div className="p-5">
            <div className="flex flex-wrap items-center gap-3">
              <RentalTypeBadge type={vehicle.rentalType === "with_driver" ? "with-driver" : vehicle.rentalType === "both" ? "both" : "self-drive"} />
              <VehicleStatusPill status={vehicle.status as "available" | "rented" | "maintenance" | "reserved"} />
              <span className="ml-auto text-lg font-extrabold text-primary">
                {formatRWF(vehicle.dailyPrice)}{" "}
                <span className="text-xs font-medium text-muted-foreground">/ day</span>
              </span>
            </div>
            <Separator className="my-5" />
            <dl className="grid gap-4 sm:grid-cols-3">
              <Spec label="Brand" value={vehicle.brand} />
              <Spec label="Model" value={vehicle.vehicleModel ?? vehicle.model ?? "—"} />
              <Spec label="Year" value={String(vehicle.year)} />
              <Spec label="Fuel" value={vehicle.fuelType} />
              <Spec label="Transmission" value={vehicle.transmission} />
              <Spec label="Seats" value={String(vehicle.seats)} />
              <Spec label="Doors" value={String(vehicle.doors)} />
              <Spec label="Plate" value={vehicle.plateNumber} />
              {vehicle.color && <Spec label="Colour" value={vehicle.color} />}
            </dl>
            {vehicle.description && (
              <p className="mt-5 text-sm text-muted-foreground">{vehicle.description}</p>
            )}
            {vehicle.features && vehicle.features.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Features</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {vehicle.features.map((f) => (
                    <li key={f} className="rounded-full bg-surface px-3 py-1 text-xs font-semibold">{f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>

        {/* Maintenance placeholder */}
        <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Wrench className="size-4" /> Maintenance history
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Maintenance records will appear here once connected.
          </p>
        </Card>
      </div>

      {/* Rental history */}
      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
        <h2 className="p-5 text-sm font-bold">Rental history</h2>
        {bLoading ? (
          <div className="p-5"><Skeleton className="h-32 rounded-xl" /></div>
        ) : bookings.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-muted-foreground">No bookings recorded for this vehicle.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((b) => {
                  const cust = typeof b.customer === "object" && b.customer
                    ? `${(b.customer as { firstName?: string }).firstName ?? ""} ${(b.customer as { lastName?: string }).lastName ?? ""}`.trim()
                    : "—";
                  return (
                    <TableRow key={b.id}>
                      <TableCell className="font-semibold">
                        <Link to="/admin/bookings/$code" params={{ code: b.bookingCode }} className="hover:underline">
                          {b.bookingCode}
                        </Link>
                      </TableCell>
                      <TableCell>{cust}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(b.startDate).toLocaleDateString()} → {new Date(b.endDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <BookingStatusPill status={b.status as "confirmed" | "active" | "pending" | "cancelled" | "completed"} />
                      </TableCell>
                      <TableCell className="text-right font-semibold">{formatRWF(b.cost.totalCost)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-semibold capitalize">{value}</dd>
    </div>
  );
}
