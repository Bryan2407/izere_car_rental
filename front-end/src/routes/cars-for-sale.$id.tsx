import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Car,
  Fuel,
  Gauge,
  Loader2,
  MapPin,
  Phone,
  Settings2,
} from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { carSalesApi, resolveApiAssetUrl } from "@/lib/api";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/cars-for-sale/$id")({
  head: () => ({
    meta: [{ title: "Car details — Izere Car Rental Rwanda" }],
  }),
  component: CarSaleDetailPage,
});

function formatRWF(n: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(n))} RWF`;
}

function CarSaleDetailPage() {
  const { id } = Route.useParams();
  const { lang } = useLanguage();

  const { data: listing, isLoading, isError } = useQuery({
    queryKey: ["car-sale", id],
    queryFn: () => carSalesApi.getById(id),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader variant="solid" />
        <div className="flex flex-1 items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="size-8 animate-spin" />
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (isError || !listing) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader variant="solid" />
        <div className="mx-auto max-w-2xl flex-1 px-4 py-20 text-center">
          <p className="text-muted-foreground">Listing not found.</p>
          <Button asChild variant="soft" className="mt-4">
            <Link to="/cars-for-sale">
              <ArrowLeft className="size-4" /> Back to listings
            </Link>
          </Button>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const displayName = `${listing.year} ${listing.brand} ${listing.model ?? listing.vehicleModel ?? ""}`.trim();
  const primaryImg = listing.images.find((i) => i.isPrimary)?.url ?? listing.images[0]?.url;

  const specs = [
    { label: "Year", value: String(listing.year) },
    { label: "Mileage", value: listing.mileage !== undefined ? `${listing.mileage.toLocaleString("en-US")} km` : "—" },
    { label: "Fuel", value: listing.fuelType },
    { label: "Transmission", value: listing.transmission },
    listing.engine ? { label: "Engine", value: listing.engine } : null,
    listing.color ? { label: "Color", value: listing.color } : null,
    listing.seats ? { label: "Seats", value: String(listing.seats) } : null,
    listing.doors ? { label: "Doors", value: String(listing.doors) } : null,
    { label: "Location", value: listing.location },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="solid" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-6 sm:px-6">
        <Button asChild variant="soft" className="mb-6">
          <Link to="/cars-for-sale">
            <ArrowLeft className="size-4" />
            {lang === "rw" ? "Subira inyuma" : "Back to listings"}
          </Link>
        </Button>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Images */}
          <div className="space-y-3">
            <div className="aspect-[16/10] overflow-hidden rounded-3xl bg-surface">
              {primaryImg ? (
                <img
                  src={resolveApiAssetUrl(primaryImg)}
                  alt={displayName}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Car className="size-20 text-muted-foreground/30" />
                </div>
              )}
            </div>
            {listing.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {listing.images.map((img) => (
                  <img
                    key={img.publicId}
                    src={resolveApiAssetUrl(img.url)}
                    alt=""
                    className="h-16 w-24 shrink-0 rounded-xl object-cover"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            {listing.category && (
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                {listing.category}
              </p>
            )}
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{displayName}</h1>
            <p className="mt-2 text-3xl font-extrabold text-primary">{formatRWF(listing.price)}</p>

            {listing.status === "sold" && (
              <span className="mt-2 inline-block rounded-full bg-destructive px-3 py-1 text-xs font-bold text-white">
                SOLD
              </span>
            )}

            {/* Quick specs */}
            <div className="mt-4 flex flex-wrap gap-3">
              {listing.mileage !== undefined && (
                <span className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                  <Gauge className="size-3.5 text-primary" />
                  {listing.mileage.toLocaleString("en-US")} km
                </span>
              )}
              <span className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                <Fuel className="size-3.5 text-primary" />
                {listing.fuelType}
              </span>
              <span className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                <Settings2 className="size-3.5 text-primary" />
                {listing.transmission}
              </span>
              <span className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                <MapPin className="size-3.5 text-primary" />
                {listing.location}
              </span>
            </div>

            {/* Spec table */}
            <dl className="mt-5 divide-y divide-border/50 rounded-2xl border border-border/70 bg-surface">
              {specs.map((s) => (
                <div key={s.label} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <dt className="text-muted-foreground">{s.label}</dt>
                  <dd className="font-semibold capitalize">{s.value}</dd>
                </div>
              ))}
            </dl>

            {/* Contact */}
            <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-sm font-bold">
                {lang === "rw" ? "Tugire ikiganiro" : "Interested in this vehicle?"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {lang === "rw"
                  ? "Twamagara kugira ngo ubone amakuru yo kugura."
                  : "Contact us to get more information or arrange a viewing."}
              </p>
              <a
                href="tel:+250788000000"
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Phone className="size-4" />
                {lang === "rw" ? "Hamagara ubu" : "Call us now"}
              </a>
            </div>
          </div>
        </div>

        {/* Description */}
        {listing.description && (
          <div className="mt-8 rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="text-base font-bold">{lang === "rw" ? "Ibisobanuro" : "Description"}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {listing.description}
            </p>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
