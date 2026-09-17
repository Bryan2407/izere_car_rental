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
import { useState } from "react";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { carSalesApi, resolveApiAssetUrl } from "@/lib/api";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/cars-for-sale/$id")({
  head: () => ({
    meta: [
      { title: "Vehicle Details — Izere Car Rental Rwanda" },
      {
        name: "description",
        content:
          "View full details, specifications and pricing for this vehicle for sale with Izere Car Rental in Rwanda.",
      },
      { property: "og:title", content: "Vehicle for Sale — Izere Car Rental" },
      { name: "canonical", content: "https://izerecarrental.com/cars-for-sale" },
    ],
  }),
  component: CarSaleDetailPage,
});

function formatRWF(n: number) {
  return `${new Intl.NumberFormat("en-RW").format(Math.round(n))} RWF`;
}

function CarSaleDetailPage() {
  const { id } = Route.useParams();
  const { lang } = useLanguage();
  const isRw = lang === "rw";
  const [activeImg, setActiveImg] = useState(0);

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
          <p className="text-muted-foreground">
            {isRw ? "Imodoka ntiboneka." : "Listing not found."}
          </p>
          <Button asChild variant="soft" className="mt-4">
            <Link to="/cars-for-sale">
              <ArrowLeft className="size-4" />
              {isRw ? "Subira inyuma" : "Back to listings"}
            </Link>
          </Button>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const displayName =
    `${listing.year} ${listing.brand} ${listing.model ?? listing.vehicleModel ?? ""}`.trim();

  const orderedImages = listing.images.length > 0
    ? [
        ...(listing.images.filter((i) => i.isPrimary)),
        ...(listing.images.filter((i) => !i.isPrimary)),
      ]
    : [];

  const currentImg = orderedImages[activeImg];

  const specs = [
    { label: isRw ? "Umwaka" : "Year", value: String(listing.year) },
    {
      label: isRw ? "Kilometero" : "Mileage",
      value: listing.mileage !== undefined
        ? `${listing.mileage.toLocaleString("en-RW")} km`
        : "—",
    },
    { label: isRw ? "Lisansi" : "Fuel", value: listing.fuelType },
    { label: isRw ? "Vitesse" : "Transmission", value: listing.transmission },
    ...(listing.engine ? [{ label: isRw ? "Injini" : "Engine", value: listing.engine }] : []),
    ...(listing.color ? [{ label: isRw ? "Ibara" : "Color", value: listing.color }] : []),
    ...(listing.seats ? [{ label: isRw ? "Intebe" : "Seats", value: String(listing.seats) }] : []),
    ...(listing.doors ? [{ label: isRw ? "Inzugi" : "Doors", value: String(listing.doors) }] : []),
    { label: isRw ? "Aho iherereye" : "Location", value: listing.location },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="solid" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-6 sm:px-6">

        <Button asChild variant="soft" className="mb-6">
          <Link to="/cars-for-sale">
            <ArrowLeft className="size-4" />
            {isRw ? "Subira ku rutonde" : "Back to listings"}
          </Link>
        </Button>

        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
          <span aria-hidden>/</span>
          <Link to="/cars-for-sale" className="hover:text-foreground transition-colors">
            {isRw ? "Imodoka Zigurishwa" : "Cars for Sale"}
          </Link>
          <span aria-hidden>/</span>
          <span className="text-foreground font-medium">{displayName}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1fr_400px]">

          {/* ── Left: images ── */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-3xl bg-surface aspect-[16/10]">
              {currentImg ? (
                <img
                  src={resolveApiAssetUrl(currentImg.url)}
                  alt={displayName}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Car className="size-20 text-muted-foreground/20" />
                </div>
              )}
            </div>

            {orderedImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {orderedImages.map((img, i) => (
                  <button
                    key={img.publicId}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      i === activeImg
                        ? "border-primary"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={resolveApiAssetUrl(img.url)}
                      alt=""
                      className="size-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Right: details ── */}
          <div className="space-y-5">
            {listing.category && (
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                {listing.category}
              </p>
            )}
            <div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">{displayName}</h1>
              <p className="mt-2 text-3xl font-extrabold text-primary">
                {formatRWF(listing.price)}
              </p>
            </div>

            {listing.status === "sold" && (
              <span className="inline-block rounded-full bg-destructive px-4 py-1.5 text-xs font-extrabold uppercase text-white">
                {isRw ? "Agurishijwe" : "Sold"}
              </span>
            )}

            {/* Quick spec pills */}
            <div className="flex flex-wrap gap-2">
              {listing.mileage !== undefined && (
                <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                  <Gauge className="size-3.5 text-primary" />
                  {listing.mileage.toLocaleString("en-RW")} km
                </span>
              )}
              <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold capitalize">
                <Fuel className="size-3.5 text-primary" />
                {listing.fuelType}
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold capitalize">
                <Settings2 className="size-3.5 text-primary" />
                {listing.transmission}
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                <MapPin className="size-3.5 text-primary" />
                {listing.location}
              </span>
            </div>

            {/* Full spec table */}
            <div className="divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/70 bg-surface">
              {specs.map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <dt className="text-muted-foreground">{s.label}</dt>
                  <dd className="font-semibold capitalize">{s.value}</dd>
                </div>
              ))}
            </div>

            {/* Contact CTA */}
            <div className="rounded-3xl border border-primary/20 bg-primary/5 p-5">
              <p className="font-bold">
                {isRw ? "Urishaka iyi modoka?" : "Interested in this vehicle?"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {isRw
                  ? "Twamagara kugira ngo ubone amakuru menshi cyangwa urebe imodoka."
                  : "Contact us to get more information or arrange a viewing."}
              </p>
              <a
                href="tel:+250783853498"
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-sm text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Phone className="size-4" />
                {isRw ? "Hamagara ubu" : "Call us now"}
              </a>
            </div>
          </div>
        </div>

        {/* Description */}
        {listing.description && (
          <div className="mt-8 rounded-3xl border border-border/70 bg-card p-6">
            <h2 className="font-bold">
              {isRw ? "Ibisobanuro" : "Description"}
            </h2>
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
