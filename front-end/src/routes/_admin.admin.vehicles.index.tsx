import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CarFront, Eye, Pencil, Plus, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState, PageHeading, VehicleStatusPill, formatRWF } from "@/components/admin/ui";
import { RentalTypeBadge } from "@/components/RentalTypeBadge";
import {
  getApiErrorMessage,
  vehicleCategoriesApi,
  vehiclesApi,
  type ApiVehicle,
  type ApiVehicleCategory,
} from "@/lib/api";
import type { RentalType } from "@/data/cars";

export const Route = createFileRoute("/_admin/admin/vehicles/")({
  head: () => ({
    meta: [
      { title: "Vehicles — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VehiclesPage,
});

type VehicleStatus = "available" | "reserved" | "active_rental" | "maintenance" | "unavailable";
const STATUSES: VehicleStatus[] = ["available", "reserved", "active_rental", "maintenance", "unavailable"];
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_VEHICLE_IMAGES = 8;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

function validateVehicleImages(files: File[]): string | null {
  if (files.length > MAX_VEHICLE_IMAGES) {
    return `Select at most ${MAX_VEHICLE_IMAGES} vehicle images.`;
  }

  const unsupported = files.find((file) => !SUPPORTED_IMAGE_TYPES.has(file.type));
  if (unsupported) {
    return `${unsupported.name} is not supported. Use a JPEG, PNG, or WebP image.`;
  }

  const oversized = files.find((file) => file.size > MAX_IMAGE_SIZE_BYTES);
  if (oversized) {
    return `${oversized.name} is larger than the 5 MB limit.`;
  }

  return null;
}

function VehiclesPage() {
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<VehicleStatus | "all">("all");
  const [editing, setEditing] = useState<ApiVehicle | null>(null);
  const [creating, setCreating] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [deleting, setDeleting] = useState<ApiVehicle | null>(null);

  // ── Fetch vehicles ──
  const { data, isLoading } = useQuery({
    queryKey: ["vehicles", "admin-list"],
    queryFn: () => vehiclesApi.list({ limit: 100 }),
  });

  const vehicles = data?.data ?? [];

  const { data: categories = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ["vehicle-categories"],
    queryFn: vehicleCategoriesApi.list,
  });

  const list = vehicles.filter(
    (v) =>
      (filter === "all" || v.status === filter) &&
      (query.trim() === "" ||
        `${v.brand} ${v.vehicleModel ?? v.model ?? ""} ${v.plateNumber}`
          .toLowerCase()
          .includes(query.toLowerCase())),
  );

  // ── Update status mutation ──
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      vehiclesApi.updateStatus(id, status),
    onSuccess: (updated) => {
      toast.success(`${updated.brand} ${updated.vehicleModel ?? updated.model} is now ${updated.status}.`);
      qc.invalidateQueries({ queryKey: ["vehicles"] });
    },
    onError: () => toast.error("Failed to update status."),
  });

  // ── Delete mutation ──
  const deleteMutation = useMutation({
    mutationFn: (id: string) => vehiclesApi.delete(id),
    onSuccess: () => {
      toast.success("Vehicle deleted.");
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      setDeleting(null);
    },
    onError: () => toast.error("Failed to delete vehicle."),
  });

  return (
    <div className="space-y-5">
      <PageHeading
        title="Vehicles"
        description={`${vehicles.length} vehicles in the fleet`}
      />

      <div className="flex flex-wrap gap-3">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, brand or plate"
          className="h-10 max-w-xs rounded-xl"
        />
        <Select value={filter} onValueChange={(v) => setFilter(v as VehicleStatus | "all")}>
          <SelectTrigger className="h-10 w-44 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={CarFront} title="No vehicles found" description="Adjust your filters or add a new vehicle." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((v) => {
            const primaryImg =
              v.images.find((i) => i.isPrimary)?.url ?? v.images[0]?.url ?? "";
            const name = `${v.brand} ${v.vehicleModel ?? v.model ?? ""}`;
            return (
              <Card key={v.id} className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
                <div className="relative aspect-[16/10] bg-surface">
                  {primaryImg && (
                    <img src={primaryImg} alt={name} loading="lazy" className="size-full object-cover" />
                  )}
                  <div className="absolute left-3 top-3">
                    <RentalTypeBadge
                      type={v.rentalType === "with_driver" ? "with-driver" : v.rentalType === "both" ? "both" : "self-drive"}
                      size="sm"
                    />
                  </div>
                  <div className="absolute right-3 top-3">
                    <VehicleStatusPill status={v.status as "available" | "rented" | "maintenance" | "reserved"} />
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-bold">{name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {v.year} · {v.plateNumber}
                      </p>
                    </div>
                    <p className="shrink-0 text-right text-sm font-extrabold text-primary">
                      {formatRWF(v.dailyPrice)}
                      <span className="block text-[10px] font-medium text-muted-foreground">per day</span>
                    </p>
                  </div>

                  <dl className="mt-4 grid grid-cols-4 gap-2 border-t border-border/70 pt-3 text-center text-xs">
                    <Spec label="Fuel" value={v.fuelType} />
                    <Spec label="Gear" value={v.transmission} />
                    <Spec label="Seats" value={String(v.seats)} />
                    <Spec label="Doors" value={String(v.doors)} />
                  </dl>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button asChild size="sm" variant="outline" className="rounded-xl">
                      <Link to="/admin/vehicles/$id" params={{ id: v.id }}>
                        <Eye className="size-4" /> View
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setEditing(v)}>
                      <Pencil className="size-4" /> Edit
                    </Button>
                    <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setDeleting(v)}>
                      <Trash2 className="size-4" /> Delete
                    </Button>
                    <Select
                      value={v.status}
                      onValueChange={(s) => updateStatus.mutate({ id: v.id, status: s })}
                    >
                      <SelectTrigger className="ml-auto h-8 w-36 rounded-xl capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s} className="capitalize">
                            {s.replace("_", " ")}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <div className="fixed bottom-6 right-6 z-30 flex gap-3">
        <Button
          variant="outline"
          onClick={() => setCreatingCategory(true)}
          className="h-14 rounded-full bg-background px-6 shadow-card"
        >
          <Plus className="size-5" /> Add Category
        </Button>
        <Button
          onClick={() => setCreating(true)}
          className="h-14 rounded-full px-6 shadow-card"
        >
          <Plus className="size-5" /> Add Vehicle
        </Button>
      </div>

      <VehicleFormDialog
        vehicle={editing}
        open={creating || editing !== null}
        onOpenChange={(o) => {
          if (!o) { setEditing(null); setCreating(false); }
        }}
        onSaved={() => qc.invalidateQueries({ queryKey: ["vehicles"] })}
        categories={categories}
        isLoadingCategories={isLoadingCategories}
      />

      <VehicleCategoryFormDialog
        open={creatingCategory}
        onOpenChange={setCreatingCategory}
        onSaved={() => qc.invalidateQueries({ queryKey: ["vehicle-categories"] })}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting?.brand} {deleting?.vehicleModel ?? deleting?.model}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the vehicle from the fleet and the public website.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep vehicle</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && deleteMutation.mutate(deleting.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? <Loader2 className="animate-spin size-4" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="truncate font-semibold capitalize">{value}</dd>
    </div>
  );
}

function VehicleFormDialog({
  vehicle,
  open,
  onOpenChange,
  onSaved,
  categories,
  isLoadingCategories,
}: {
  vehicle: ApiVehicle | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
  categories: ApiVehicleCategory[];
  isLoadingCategories: boolean;
}) {
  const [rentalType, setRentalType] = useState<RentalType>(
    vehicle?.rentalType === "with_driver" ? "with-driver" :
    vehicle?.rentalType === "both" ? "both" : "self-drive",
  );
  const [fuelType, setFuelType] = useState(vehicle?.fuelType ?? "petrol");
  const [transmission, setTransmission] = useState(vehicle?.transmission ?? "automatic");
  const [categoryId, setCategoryId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdVehicle, setCreatedVehicle] = useState<ApiVehicle | null>(null);
  const activeVehicle = vehicle ?? createdVehicle;

  // Reset state when dialog opens with a different vehicle
  const prevVehicleId = vehicle?.id;
  useEffect(() => {
    if (!open) {
      setCreatedVehicle(null);
    }
    setFuelType(vehicle?.fuelType ?? "petrol");
    setTransmission(vehicle?.transmission ?? "automatic");
    setRentalType(
      vehicle?.rentalType === "with_driver" ? "with-driver" :
      vehicle?.rentalType === "both" ? "both" : "self-drive",
    );
    const existingCategory = categories.find(
      (category) => category.id === vehicle?.categoryId || category.name === vehicle?.category,
    );
    setCategoryId(existingCategory?.id ?? "");
    setFormError(null);
    setFiles([]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prevVehicleId, open, categories]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const imageError = validateVehicleImages(files);
    if (imageError) {
      setFormError(imageError);
      toast.error(imageError);
      return;
    }

    setSaving(true);

    const fd = new FormData(e.currentTarget);

    const payload: Record<string, unknown> = {
      brand: String(fd.get("brand") ?? "").trim(),
      vehicleModel: String(fd.get("vehicleModel") ?? "").trim(),
      year: Number(fd.get("year")),
      dailyPrice: Number(fd.get("dailyPrice")),
      fuelType,
      transmission,
      seats: Number(fd.get("seats")),
      doors: Number(fd.get("doors")),
      plateNumber: String(fd.get("plateNumber") ?? "").toUpperCase().trim(),
      rentalType: rentalType === "with-driver" ? "with_driver" : rentalType === "both" ? "both" : "self_drive",
      // New fields
      luggage: Number(fd.get("luggage") || 0),
      categoryId: categoryId || undefined,
      consumption: String(fd.get("consumption") ?? "").trim() || undefined,
      color: String(fd.get("color") ?? "").trim() || undefined,
      airConditioning: (fd.get("airConditioning") as string | null) === "on",
      description: String(fd.get("description") ?? "").trim() || undefined,
      features: String(fd.get("featuresText") ?? "")
        .split("\n")
        .map((f) => f.trim())
        .filter(Boolean),
    };

    try {
      let saved: ApiVehicle;

      if (activeVehicle) {
        // Update existing vehicle
        saved = await vehiclesApi.update(activeVehicle.id, payload);
      } else {
        saved = await vehiclesApi.create(payload);
      }

      // Upload images if any were selected
      if (files.length > 0) {
        try {
          await vehiclesApi.uploadImages(saved.id, files);
        } catch (uploadErr: unknown) {
          // The vehicle record was saved. Keep the dialog open and turn it into
          // an edit form so a retry cannot create a duplicate vehicle.
          if (!vehicle) setCreatedVehicle(saved);
          const msg = `Vehicle saved, but the images could not be uploaded: ${getApiErrorMessage(uploadErr, "Unknown upload error")}`;
          setFormError(`${msg} Please correct the issue and try again.`);
          toast.error(msg);
          onSaved();
          return;
        }
      }

      toast.success(activeVehicle ? "Vehicle updated." : "Vehicle created.");
      onSaved();
      onOpenChange(false);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, "Failed to save vehicle.");
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {activeVehicle
              ? `Edit ${activeVehicle.brand} ${activeVehicle.vehicleModel ?? activeVehicle.model}`
              : "Add vehicle"}
          </DialogTitle>
          <DialogDescription>All fields are saved to the database.</DialogDescription>
        </DialogHeader>

        {formError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Brand" name="brand" defaultValue={activeVehicle?.brand} required />
            <FormField label="Model" name="vehicleModel" defaultValue={activeVehicle?.vehicleModel ?? activeVehicle?.model} required />
            <FormField label="Year" name="year" type="number" defaultValue={activeVehicle?.year ?? new Date().getFullYear()} required />
            <FormField label="Daily price (RWF)" name="dailyPrice" type="number" defaultValue={activeVehicle?.dailyPrice} required />

            {/* Fuel type — Select with exact enum values */}
            <div className="space-y-1.5">
              <Label>Fuel type</Label>
              <Select value={fuelType} onValueChange={setFuelType}>
                <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="petrol">Petrol</SelectItem>
                  <SelectItem value="diesel">Diesel</SelectItem>
                  <SelectItem value="electric">Electric</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Transmission — Select with exact enum values */}
            <div className="space-y-1.5">
              <Label>Transmission</Label>
              <Select value={transmission} onValueChange={setTransmission}>
                <SelectTrigger className="h-10 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="automatic">Automatic</SelectItem>
                  <SelectItem value="manual">Manual</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <FormField label="Seats" name="seats" type="number" defaultValue={activeVehicle?.seats ?? 5} required />
            <FormField label="Doors" name="doors" type="number" defaultValue={activeVehicle?.doors ?? 4} required />
            <FormField label="Luggage capacity" name="luggage" type="number" defaultValue={activeVehicle?.luggage ?? 2} placeholder="e.g. 3" />
            <VehicleCategorySelect
              categories={categories}
              categoryId={categoryId}
              isLoading={isLoadingCategories}
              onValueChange={setCategoryId}
            />
            <FormField label="Fuel consumption" name="consumption" defaultValue={activeVehicle?.consumption} placeholder="e.g. 8.5 L / 100 km" />
            <FormField label="Plate number" name="plateNumber" defaultValue={activeVehicle?.plateNumber} required />
            <FormField label="Colour" name="color" defaultValue={activeVehicle?.color} placeholder="e.g. White" />

            {/* Air conditioning toggle */}
            <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-surface/60 p-3">
              <Label htmlFor="ac-toggle" className="flex-1 cursor-pointer text-sm font-semibold">
                Air conditioning
              </Label>
              <input
                type="checkbox"
                id="ac-toggle"
                name="airConditioning"
                defaultChecked={activeVehicle?.airConditioning ?? true}
                className="size-4 rounded"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label>Description <span className="text-xs text-muted-foreground">(shown in catalog)</span></Label>
            <textarea
              name="description"
              defaultValue={activeVehicle?.description ?? ""}
              rows={3}
              placeholder="Brief description shown to customers on the public website..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Features */}
          <div className="space-y-1.5">
            <Label>Features <span className="text-xs text-muted-foreground">(one per line)</span></Label>
            <textarea
              name="featuresText"
              defaultValue={(activeVehicle?.features ?? []).join("\n")}
              rows={4}
              placeholder={"Bluetooth audio\nReverse camera\nCruise control\nAirbags"}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Image upload */}
          <div className="space-y-2 rounded-2xl border border-border/70 bg-surface/60 p-4">
            <Label htmlFor="vehicle-images">Vehicle images</Label>
            <Input
              id="vehicle-images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              className="h-11 cursor-pointer rounded-xl py-2 file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-semibold"
            />
            {files.length > 0 && (
              <ul className="space-y-1 text-xs text-muted-foreground">
                {files.map((f) => <li key={f.name} className="truncate">{f.name}</li>)}
              </ul>
            )}
          </div>

          {/* Rental type */}
          <div className="space-y-2 rounded-2xl border border-border/70 bg-surface/60 p-4">
            <Label>Rental type</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {(["self-drive", "with-driver", "both"] as RentalType[]).map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setRentalType(rt)}
                  className={`flex items-center justify-center rounded-xl border-2 p-3 transition-colors ${
                    rentalType === rt ? "border-primary bg-background" : "border-transparent bg-background/60"
                  }`}
                >
                  {rt === "both" ? (
                    <span className="text-xs font-bold uppercase tracking-wide text-foreground">Both</span>
                  ) : (
                    <RentalTypeBadge type={rt} size="sm" />
                  )}
                </button>
              ))}
            </div>
            {rentalType === "both" && (
              <p className="text-[11px] text-muted-foreground">
                Customers will see both "Self Drive" and "With Driver" options for this vehicle.
              </p>
            )}
          </div>

          <Button type="submit" className="w-full rounded-xl" disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {activeVehicle ? "Save changes" : "Create vehicle"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VehicleCategorySelect({
  categories,
  categoryId,
  isLoading,
  onValueChange,
}: {
  categories: ApiVehicleCategory[];
  categoryId: string;
  isLoading: boolean;
  onValueChange: (value: string) => void;
}) {
  const selectedCategory = categories.find((category) => category.id === categoryId);

  return (
    <div className="space-y-1.5">
      <Label>Category</Label>
      <Select
        value={categoryId || undefined}
        onValueChange={onValueChange}
        disabled={isLoading || categories.length === 0}
      >
        <SelectTrigger className="h-10 rounded-xl">
          <SelectValue placeholder={isLoading ? "Loading categories..." : "Select a category"} />
        </SelectTrigger>
        <SelectContent>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!isLoading && categories.length === 0 && (
        <p className="text-xs text-muted-foreground">Create a category first to select it here.</p>
      )}
      {selectedCategory && (
        <p className="text-xs text-muted-foreground">{selectedCategory.description}</p>
      )}
    </div>
  );
}

function VehicleCategoryFormDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const formData = new FormData(e.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();

    if (!name || !description) {
      setFormError("Category name and description are required.");
      return;
    }

    setSaving(true);
    try {
      await vehicleCategoriesApi.create({ name, description });
      toast.success("Category created.");
      onSaved();
      onOpenChange(false);
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, "Failed to create category.");
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setFormError(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add category</DialogTitle>
          <DialogDescription>
            Describe the vehicle category. Individual vehicles keep their own descriptions.
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="category-name">Name</Label>
            <Input
              id="category-name"
              name="name"
              required
              maxLength={50}
              placeholder="e.g. Compact SUV"
              className="h-10 rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="category-description">Description</Label>
            <textarea
              id="category-description"
              name="description"
              required
              maxLength={500}
              rows={4}
              placeholder="Describe the type of vehicles in this category..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <Button type="submit" className="w-full rounded-xl" disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Create category
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FormField({
  label, name, defaultValue, type = "text", placeholder, required,
}: {
  label: string; name: string; defaultValue?: string | number;
  type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type={type}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="h-10 rounded-xl"
      />
    </div>
  );
}
