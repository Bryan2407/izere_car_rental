import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Car,
  ExternalLink,
  ImagePlus,
  Images,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeading } from "@/components/admin/ui";
import {
  carSalesApi,
  saleCategoriesApi,
  resolveApiAssetUrl,
  getApiErrorMessage,
  type ApiCarSale,
  type ApiSaleCategory,
} from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/sales/")({
  head: () => ({
    meta: [
      { title: "Cars for Sale — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SalesPage,
});

function formatRWF(n: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(n))} RWF`;
}

const STATUS_COLORS: Record<string, string> = {
  available: "bg-emerald-100 text-emerald-800",
  sold: "bg-slate-200 text-slate-700",
  reserved: "bg-amber-100 text-amber-800",
  unavailable: "bg-red-100 text-red-700",
};

function SalesPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["car-sales", "admin"],
    queryFn: () => carSalesApi.list({ limit: 100 }),
    staleTime: 30_000,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["sale-categories"],
    queryFn: saleCategoriesApi.list,
    staleTime: 60_000,
  });

  const toggleFeatured = useMutation({
    mutationFn: ({ id, featured }: { id: string; featured: boolean }) =>
      carSalesApi.update(id, { featured }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["car-sales"] }),
    onError: () => toast.error("Failed to update listing."),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      carSalesApi.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["car-sales"] }),
    onError: () => toast.error("Failed to update status."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => carSalesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["car-sales"] });
      toast.success("Listing deleted.");
    },
    onError: () => toast.error("Failed to delete listing."),
  });

  const listings = data?.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeading
        title="Cars for Sale"
        description={`${listings.length} listings`}
        action={
          <div className="flex gap-2">
            <SaleCategoryManager categories={categories} onUpdate={() => qc.invalidateQueries({ queryKey: ["sale-categories"] })} />
            <AddListingDialog
              categories={categories}
              onCreated={() => qc.invalidateQueries({ queryKey: ["car-sales"] })}
            />
          </div>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 rounded-2xl border-dashed p-12 text-center shadow-none">
          <Car className="size-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No listings yet. Add your first car for sale.</p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((car) => (
            <SaleListingCard
              key={car.id}
              car={car}
              categories={categories}
              onToggleFeatured={() => toggleFeatured.mutate({ id: car.id, featured: !car.featured })}
              onStatusChange={(s) => updateStatus.mutate({ id: car.id, status: s })}
              onDelete={() => deleteMutation.mutate(car.id)}
              onUpdated={() => qc.invalidateQueries({ queryKey: ["car-sales"] })}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Listing card ─────────────────────────────────────────────────────────────

function SaleListingCard({
  car,
  categories,
  onToggleFeatured,
  onStatusChange,
  onDelete,
  onUpdated,
}: {
  car: ApiCarSale;
  categories: ApiSaleCategory[];
  onToggleFeatured: () => void;
  onStatusChange: (s: string) => void;
  onDelete: () => void;
  onUpdated: () => void;
}) {
  const displayName = `${car.year} ${car.brand} ${car.model ?? car.vehicleModel ?? ""}`.trim();
  const primaryImg = car.images.find((i) => i.isPrimary)?.url ?? car.images[0]?.url;

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
      <div className="relative aspect-video bg-surface">
        {primaryImg ? (
          <img
            src={resolveApiAssetUrl(primaryImg)}
            alt={displayName}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Car className="size-10 text-muted-foreground/30" />
          </div>
        )}
        {car.featured && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-gold-foreground">
            <Star className="size-2.5" /> Featured
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{displayName}</p>
            <p className="text-lg font-extrabold text-primary">{formatRWF(car.price)}</p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8 shrink-0">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to="/cars-for-sale/$id" params={{ id: car.id }} target="_blank">
                  <ExternalLink className="size-4" /> View public page
                </Link>
              </DropdownMenuItem>
              <EditListingDialog car={car} categories={categories} onUpdated={onUpdated}>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  <Pencil className="size-4" /> Edit
                </DropdownMenuItem>
              </EditListingDialog>
              <ManageImagesDialog car={car} onUpdated={onUpdated}>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  <Images className="size-4" /> Manage images
                </DropdownMenuItem>
              </ManageImagesDialog>
              <DropdownMenuItem onClick={onToggleFeatured}>
                {car.featured
                  ? <><StarOff className="size-4" /> Remove featured</>
                  : <><Star className="size-4" /> Mark as featured</>
                }
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {["available", "reserved", "sold", "unavailable"]
                .filter((s) => s !== car.status)
                .map((s) => (
                  <DropdownMenuItem key={s} onClick={() => onStatusChange(s)}>
                    Mark as {s}
                  </DropdownMenuItem>
                ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={onDelete}>
                <Trash2 className="size-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
          {car.mileage !== undefined && <span>{car.mileage.toLocaleString("en-US")} km</span>}
          <span>·</span>
          <span className="capitalize">{car.fuelType}</span>
          <span>·</span>
          <span className="capitalize">{car.transmission}</span>
        </div>

        <span
          className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_COLORS[car.status] ?? "bg-surface text-foreground"}`}
        >
          {car.status}
        </span>
      </div>
    </Card>
  );
}

// ── Manage Images dialog (set primary image) ─────────────────────────────────

function ManageImagesDialog({
  car,
  onUpdated,
  children,
}: {
  car: ApiCarSale;
  onUpdated: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const setPrimary = useMutation({
    mutationFn: (publicId: string) => carSalesApi.setPrimaryImage(car.id, publicId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["car-sales"] });
      onUpdated();
      toast.success("Primary image updated.");
    },
    onError: () => toast.error("Failed to set primary image."),
  });

  const displayName = `${car.year} ${car.brand} ${car.model ?? car.vehicleModel ?? ""}`.trim();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage images — {displayName}</DialogTitle>
        </DialogHeader>

        {car.images.length === 0 ? (
          <div className="flex aspect-video items-center justify-center rounded-2xl bg-surface text-sm text-muted-foreground">
            No images uploaded yet.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {car.images.map((img, i) => (
              <figure key={img.publicId} className="overflow-hidden rounded-xl border border-border/70 bg-background">
                <img
                  src={resolveApiAssetUrl(img.url)}
                  alt={`${displayName} photo ${i + 1}`}
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className="flex items-center justify-between gap-2 p-2">
                  {img.isPrimary ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                      <Star className="size-3 fill-current" /> Primary
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Image</span>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant={img.isPrimary ? "soft" : "outline"}
                    disabled={img.isPrimary || setPrimary.isPending}
                    onClick={() => setPrimary.mutate(img.publicId)}
                  >
                    {setPrimary.isPending && setPrimary.variables === img.publicId ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <Star className="size-3" />
                    )}
                    {img.isPrimary ? "Primary" : "Set primary"}
                  </Button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── Add listing dialog ────────────────────────────────────────────────────────

function AddListingDialog({
  categories,
  onCreated,
}: {
  categories: ApiSaleCategory[];
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<File[]>([]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const fd = new FormData(e.currentTarget);

    try {
      const listing = await carSalesApi.create({
        brand: String(fd.get("brand")).trim(),
        vehicleModel: String(fd.get("vehicleModel")).trim(),
        year: parseInt(String(fd.get("year")), 10),
        price: parseFloat(String(fd.get("price"))),
        mileage: fd.get("mileage") ? parseInt(String(fd.get("mileage")), 10) : undefined,
        transmission: String(fd.get("transmission")),
        fuelType: String(fd.get("fuelType")),
        engine: String(fd.get("engine") || "").trim() || undefined,
        color: String(fd.get("color") || "").trim() || undefined,
        location: String(fd.get("location")).trim(),
        description: String(fd.get("description") || "").trim() || undefined,
        categoryId: String(fd.get("categoryId") || "") || undefined,
      });
      // Upload images if selected
      if (images.length > 0) {
        try {
          await carSalesApi.uploadImages(listing.id, images);
        } catch {
          toast.warning("Listing created but images failed to upload. Add them from the edit menu.");
        }
      }
      toast.success("Listing created.");
      onCreated();
      setOpen(false);
      setImages([]);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to create listing."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setImages([]); }}>
      <DialogTrigger asChild>
        <Button className="rounded-xl"><Plus className="size-4" /> Add car for sale</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>Add car for sale</DialogTitle></DialogHeader>
        {error && <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <ListingForm
          categories={categories}
          saving={saving}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
          images={images}
          onImagesChange={setImages}
        />
      </DialogContent>
    </Dialog>
  );
}

// ── Edit listing dialog ───────────────────────────────────────────────────────

function EditListingDialog({
  car,
  categories,
  onUpdated,
  children,
}: {
  car: ApiCarSale;
  categories: ApiSaleCategory[];
  onUpdated: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<File[]>([]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const fd = new FormData(e.currentTarget);

    try {
      await carSalesApi.update(car.id, {
        brand: String(fd.get("brand")).trim(),
        vehicleModel: String(fd.get("vehicleModel")).trim(),
        year: parseInt(String(fd.get("year")), 10),
        price: parseFloat(String(fd.get("price"))),
        mileage: fd.get("mileage") ? parseInt(String(fd.get("mileage")), 10) : undefined,
        transmission: String(fd.get("transmission")),
        fuelType: String(fd.get("fuelType")),
        engine: String(fd.get("engine") || "").trim() || undefined,
        color: String(fd.get("color") || "").trim() || undefined,
        location: String(fd.get("location")).trim(),
        description: String(fd.get("description") || "").trim() || undefined,
        categoryId: String(fd.get("categoryId") || "") || undefined,
      });
      if (images.length > 0) {
        try {
          await carSalesApi.uploadImages(car.id, images);
        } catch {
          toast.warning("Details saved but images failed to upload.");
        }
      }
      toast.success("Listing updated.");
      onUpdated();
      setOpen(false);
      setImages([]);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update listing."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setImages([]); }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>Edit listing</DialogTitle></DialogHeader>
        {error && <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <ListingForm
          categories={categories}
          saving={saving}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
          defaultValues={car}
          images={images}
          onImagesChange={setImages}
        />
      </DialogContent>
    </Dialog>
  );
}

// ── Shared form ───────────────────────────────────────────────────────────────

function ListingForm({
  categories,
  saving,
  onSubmit,
  onCancel,
  defaultValues,
  images,
  onImagesChange,
}: {
  categories: ApiSaleCategory[];
  saving: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  defaultValues?: Partial<ApiCarSale>;
  images: File[];
  onImagesChange: (files: File[]) => void;
}) {
  const v = defaultValues ?? {};

  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
      <div className="space-y-1.5">
        <Label>Brand *</Label>
        <Input name="brand" required defaultValue={v.brand} />
      </div>
      <div className="space-y-1.5">
        <Label>Model *</Label>
        <Input name="vehicleModel" required defaultValue={v.model ?? v.vehicleModel} />
      </div>
      <div className="space-y-1.5">
        <Label>Year *</Label>
        <Input name="year" type="number" min={1990} required defaultValue={v.year} />
      </div>
      <div className="space-y-1.5">
        <Label>Price (RWF) *</Label>
        <Input name="price" type="number" min={0} required defaultValue={v.price} />
      </div>
      <div className="space-y-1.5">
        <Label>Mileage (km)</Label>
        <Input name="mileage" type="number" min={0} defaultValue={v.mileage} />
      </div>
      <div className="space-y-1.5">
        <Label>Transmission *</Label>
        <select name="transmission" required defaultValue={v.transmission ?? "automatic"} className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
          <option value="automatic">Automatic</option>
          <option value="manual">Manual</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label>Fuel type *</Label>
        <select name="fuelType" required defaultValue={v.fuelType ?? "petrol"} className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
          <option value="petrol">Petrol</option>
          <option value="diesel">Diesel</option>
          <option value="electric">Electric</option>
          <option value="hybrid">Hybrid</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label>Location *</Label>
        <Input name="location" required defaultValue={v.location ?? "Kigali"} />
      </div>
      <div className="space-y-1.5">
        <Label>Color</Label>
        <Input name="color" defaultValue={v.color} />
      </div>
      <div className="space-y-1.5">
        <Label>Engine</Label>
        <Input name="engine" placeholder="e.g. 2.0L 4-cyl" defaultValue={v.engine} />
      </div>
      {categories.length > 0 && (
        <div className="space-y-1.5">
          <Label>Category</Label>
          <select name="categoryId" defaultValue={v.categoryId ?? ""} className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Image upload */}
      <div className="col-span-full space-y-2 rounded-2xl border border-border/70 bg-surface/60 p-4">
        <Label className="flex items-center gap-2">
          <ImagePlus className="size-4" />
          Images {defaultValues ? "(add more)" : ""}
        </Label>
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => onImagesChange(Array.from(e.target.files ?? []))}
          className="h-11 cursor-pointer rounded-xl py-2 file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-semibold"
        />
        {images.length > 0 && (
          <p className="text-xs text-muted-foreground">{images.length} file(s) selected</p>
        )}
        {defaultValues && (defaultValues.images?.length ?? 0) > 0 && (
          <p className="text-xs text-muted-foreground">
            {defaultValues.images?.length} existing image(s). Uploading new ones will be added.
          </p>
        )}
      </div>

      <div className="col-span-full space-y-1.5">
        <Label>Description</Label>
        <Textarea name="description" rows={4} defaultValue={v.description} />
      </div>

      <DialogFooter className="col-span-full">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          Save listing
        </Button>
      </DialogFooter>
    </form>
  );
}

// ── Sale Category Manager ─────────────────────────────────────────────────────

function SaleCategoryManager({
  categories,
  onUpdate,
}: {
  categories: ApiSaleCategory[];
  onUpdate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await saleCategoriesApi.create({ name: name.trim(), description: description.trim() });
      toast.success("Category added.");
      setName("");
      setDescription("");
      onUpdate();
    } catch {
      toast.error("Failed to add category.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await saleCategoriesApi.delete(id);
      toast.success("Category deleted.");
      onUpdate();
    } catch {
      toast.error("Failed to delete category.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="rounded-xl">Manage categories</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Sale categories</DialogTitle></DialogHeader>

        <form onSubmit={handleAdd} className="flex gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name" required className="rounded-xl" />
          <Button type="submit" disabled={saving} className="rounded-xl">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          </Button>
        </form>

        <div className="mt-2 space-y-2">
          {categories.length === 0 && <p className="text-sm text-muted-foreground">No categories yet.</p>}
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2">
              <span className="text-sm font-semibold">{c.name}</span>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}>
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
