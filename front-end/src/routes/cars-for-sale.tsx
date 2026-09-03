import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Car,
  Fuel,
  Gauge,
  Loader2,
  MapPin,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { carSalesApi, saleCategoriesApi, resolveApiAssetUrl, type ApiCarSale } from "@/lib/api";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/cars-for-sale")({
  head: () => ({
    meta: [
      { title: "Cars for Sale — Izere Car Rental Rwanda" },
      {
        name: "description",
        content:
          "Browse quality vehicles for sale across Rwanda. Filter by brand, price, fuel type and more.",
      },
    ],
  }),
  component: CarsForSalePage,
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatRWF(n: number) {
  return `${new Intl.NumberFormat("en-RW").format(Math.round(n))} RWF`;
}

// ── Sale Car Card — matches the style of CarCard on /cars ─────────────────────

function SaleCarCard({ car, index }: { car: ApiCarSale; index: number }) {
  const primaryImg =
    car.images.find((i) => i.isPrimary)?.url ?? car.images[0]?.url;
  const displayName = `${car.brand} ${car.model ?? car.vehicleModel ?? ""}`.trim();

  return (
    <div
      className="animate-rise group flex flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card transition-shadow hover:shadow-lift"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
        {primaryImg ? (
          <img
            src={resolveApiAssetUrl(primaryImg)}
            alt={displayName}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Car className="size-16 text-muted-foreground/20" />
          </div>
        )}

        {/* Category badge */}
        {car.category && (
          <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-ink/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink-foreground backdrop-blur">
            {car.category}
          </span>
        )}

        {/* Featured badge */}
        {car.featured && (
          <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gold-foreground">
            Featured
          </span>
        )}

        {/* Sold overlay */}
        {car.status === "sold" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="rounded-full bg-destructive px-5 py-2 text-sm font-extrabold uppercase text-white">
              Sold
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {car.year}
          </p>
          <h3 className="mt-0.5 truncate text-base font-extrabold leading-snug">
            {displayName}
          </h3>
          <p className="mt-1 text-xl font-extrabold text-primary">{formatRWF(car.price)}</p>
        </div>

        {/* Specs row */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {car.mileage !== undefined && (
            <span className="flex items-center gap-1">
              <Gauge className="size-3.5 shrink-0" />
              {car.mileage.toLocaleString("en-RW")} km
            </span>
          )}
          <span className="flex items-center gap-1 capitalize">
            <Fuel className="size-3.5 shrink-0" />
            {car.fuelType}
          </span>
          <span className="flex items-center gap-1 capitalize">
            <Settings2 className="size-3.5 shrink-0" />
            {car.transmission}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0" />
            {car.location}
          </span>
        </div>

        {/* CTA */}
        <div className="mt-auto">
          <Link
            to="/cars-for-sale/$id"
            params={{ id: car.id }}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-surface font-semibold text-sm text-foreground transition-colors hover:bg-primary hover:text-primary-foreground border border-border/70 hover:border-primary"
          >
            View details
            <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

function CarsForSalePage() {
  const { t, lang } = useLanguage();
  const isRw = lang === "rw";

  const [fuelType, setFuelType] = useState("all");
  const [transmission, setTransmission] = useState("all");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt-desc");

  const { data: categories = [] } = useQuery({
    queryKey: ["sale-categories"],
    queryFn: saleCategoriesApi.list,
    staleTime: 5 * 60 * 1000,
  });

  const [sort, sortOrder] = sortBy.split("-") as [string, "asc" | "desc"];

  const { data, isLoading, isError } = useQuery({
    queryKey: ["car-sales", "public", fuelType, transmission, category, sort, sortOrder],
    queryFn: () =>
      carSalesApi.list({
        status: "available",
        fuelType: fuelType !== "all" ? fuelType : undefined,
        transmission: transmission !== "all" ? transmission : undefined,
        category: category !== "all" ? category : undefined,
        sort,
        order: sortOrder,
        limit: 24,
      }),
    staleTime: 60 * 1000,
  });

  const listings = data?.data ?? [];
  const total = data?.pagination?.total ?? 0;
  const hasFilters = fuelType !== "all" || transmission !== "all" || category !== "all";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="solid" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-6 sm:px-6">

        {/* Back + heading */}
        <Button asChild variant="soft" className="mb-6">
          <Link to="/">
            <ArrowLeft className="size-4" />
            {isRw ? "Subira ahabanza" : "Back to home"}
          </Link>
        </Button>

        <h1 className="text-2xl font-extrabold sm:text-3xl">
          {isRw ? "Imodoka Zigurishwa" : "Cars for Sale"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isRw
            ? "Shakisha imodoka nziza mu Rwanda"
            : "Browse quality vehicles available for purchase across Rwanda"}
        </p>

        {/* Filter bar */}
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-3xl border border-border/70 bg-card px-4 py-3 shadow-card">
          <SlidersHorizontal className="size-4 shrink-0 text-muted-foreground" />

          {categories.length > 0 && (
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-10 w-40 rounded-2xl">
                <SelectValue placeholder={isRw ? "Ubwoko" : "Category"} />
              </SelectTrigger>
              <SelectContent className="rounded-2xl">
                <SelectItem value="all">{isRw ? "Ubwoko bwose" : "All categories"}</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={fuelType} onValueChange={setFuelType}>
            <SelectTrigger className="h-10 w-36 rounded-2xl">
              <SelectValue placeholder={isRw ? "Lisansi" : "Fuel"} />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="all">{isRw ? "Yose" : "All fuels"}</SelectItem>
              <SelectItem value="petrol">Petrol</SelectItem>
              <SelectItem value="diesel">Diesel</SelectItem>
              <SelectItem value="electric">Electric</SelectItem>
              <SelectItem value="hybrid">Hybrid</SelectItem>
            </SelectContent>
          </Select>

          <Select value={transmission} onValueChange={setTransmission}>
            <SelectTrigger className="h-10 w-40 rounded-2xl">
              <SelectValue placeholder={isRw ? "Vitesse" : "Transmission"} />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="all">{isRw ? "Yose" : "All"}</SelectItem>
              <SelectItem value="automatic">Automatic</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-10 w-44 rounded-2xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="createdAt-desc">{isRw ? "Bishya mbere" : "Newest first"}</SelectItem>
              <SelectItem value="price-asc">{isRw ? "Igiciro: hasi → hejuru" : "Price: low → high"}</SelectItem>
              <SelectItem value="price-desc">{isRw ? "Igiciro: hejuru → hasi" : "Price: high → low"}</SelectItem>
              <SelectItem value="year-desc">{isRw ? "Umwaka mushya" : "Newest year"}</SelectItem>
              <SelectItem value="mileage-asc">{isRw ? "Kilometero nkeya" : "Lowest mileage"}</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="rounded-2xl text-xs"
              onClick={() => { setFuelType("all"); setTransmission("all"); setCategory("all"); }}
            >
              {isRw ? "Siba filtre" : "Clear filters"}
            </Button>
          )}
        </div>

        {/* Count */}
        {!isLoading && !isError && (
          <p className="mt-5 text-sm font-semibold text-primary">
            {total} {total === 1
              ? (isRw ? "imodoka ihari" : "vehicle available")
              : (isRw ? "imodoka zihari" : "vehicles available")}
          </p>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="mt-16 flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="size-8 animate-spin" />
            <p className="text-sm">{isRw ? "Turashakisha…" : "Loading vehicles…"}</p>
          </div>
        )}

        {/* Error */}
        {isError && !isLoading && (
          <p className="mt-10 rounded-3xl border border-dashed border-destructive/30 bg-destructive/5 p-10 text-center text-sm text-destructive">
            {isRw
              ? "Ntibishobotse. Ongera ugerageze cyangwa utumaganire."
              : "Could not load listings. Please try again or contact support."}
          </p>
        )}

        {/* Empty */}
        {!isLoading && !isError && listings.length === 0 && (
          <div className="mt-10 rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-muted-foreground">
            <p>
              {hasFilters
                ? (isRw ? "Nta modoka ihuye na filtre yawe." : "No vehicles match your filters.")
                : (isRw ? "Nta modoka zigurishwa ubu." : "No vehicles for sale at the moment.")}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setFuelType("all"); setTransmission("all"); setCategory("all"); }}
                className="mt-3 text-sm font-semibold text-primary underline-offset-2 hover:underline"
              >
                {isRw ? "Erekana imodoka zose" : "Show all vehicles"}
              </button>
            )}
          </div>
        )}

        {/* Grid — same 3-col pattern as /cars */}
        {!isLoading && !isError && listings.length > 0 && (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((car, i) => (
              <SaleCarCard key={car.id} car={car} index={i} />
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
