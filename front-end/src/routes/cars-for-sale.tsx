import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Car,
  Fuel,
  Gauge,
  Loader2,
  MapPin,
  Settings2,
  SlidersHorizontal,
  Tag,
} from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
          "Browse quality used and new vehicles for sale in Rwanda. Filter by brand, price, year and more.",
      },
    ],
  }),
  component: CarsForSalePage,
});

function formatRWF(n: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(n))} RWF`;
}

function SaleCarCard({ car }: { car: ApiCarSale }) {
  const primaryImg = car.images.find((i) => i.isPrimary)?.url ?? car.images[0]?.url;
  const displayName = `${car.year} ${car.brand} ${car.model ?? car.vehicleModel ?? ""}`.trim();

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card transition-shadow hover:shadow-lift">
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
        {primaryImg ? (
          <img
            src={resolveApiAssetUrl(primaryImg)}
            alt={displayName}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Car className="size-16 text-muted-foreground/30" />
          </div>
        )}
        {car.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gold-foreground">
            Featured
          </span>
        )}
        {car.status === "sold" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="rounded-full bg-destructive px-4 py-2 text-sm font-bold text-white">SOLD</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          {car.category ?? car.fuelType}
        </p>
        <h3 className="mt-1 text-base font-extrabold leading-snug">{displayName}</h3>
        <p className="mt-1 text-xl font-extrabold text-primary">{formatRWF(car.price)}</p>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {car.mileage !== undefined && (
            <span className="flex items-center gap-1">
              <Gauge className="size-3.5" />
              {car.mileage.toLocaleString("en-US")} km
            </span>
          )}
          <span className="flex items-center gap-1">
            <Fuel className="size-3.5" />
            {car.fuelType}
          </span>
          <span className="flex items-center gap-1">
            <Settings2 className="size-3.5" />
            {car.transmission}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5" />
            {car.location}
          </span>
        </div>

        <div className="mt-auto pt-4">
          <Link
            to="/cars-for-sale/$id"
            params={{ id: car.id }}
            className="inline-flex h-10 w-full items-center justify-center rounded-2xl border border-primary/30 bg-primary/5 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            View details →
          </Link>
        </div>
      </div>
    </div>
  );
}

function CarsForSalePage() {
  const { lang } = useLanguage();

  // Filters
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [fuelType, setFuelType] = useState("");
  const [transmission, setTransmission] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState<"asc" | "desc">("desc");

  const { data: categories = [] } = useQuery({
    queryKey: ["sale-categories"],
    queryFn: saleCategoriesApi.list,
    staleTime: 5 * 60 * 1000,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["car-sales", "public", search, brand, category, fuelType, transmission, sortBy, order],
    queryFn: () =>
      carSalesApi.list({
        status: "available",
        search: search || undefined,
        brand: brand || undefined,
        category: category || undefined,
        fuelType: fuelType || undefined,
        transmission: transmission || undefined,
        sort: sortBy,
        order,
        limit: 24,
      }),
    staleTime: 60 * 1000,
  });

  const listings = data?.data ?? [];
  const total = data?.pagination?.total ?? 0;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="solid" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-20 pt-8 sm:px-6">
        {/* Heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold sm:text-4xl">
            {lang === "rw" ? "Imodoka Zigurishwa" : "Cars for Sale"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {lang === "rw"
              ? "Shakisha imodoka nziza mu Rwanda"
              : "Browse quality vehicles available for purchase across Rwanda"}
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border/70 bg-card p-4">
          <SlidersHorizontal className="size-4 shrink-0 text-muted-foreground" />

          <Input
            placeholder={lang === "rw" ? "Shakisha…" : "Search brand, model…"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 min-w-[160px] flex-1 rounded-xl"
          />

          {categories.length > 0 && (
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-10 w-40 rounded-xl">
                <SelectValue placeholder={lang === "rw" ? "Ubwoko" : "Category"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={fuelType} onValueChange={setFuelType}>
            <SelectTrigger className="h-10 w-36 rounded-xl">
              <SelectValue placeholder="Fuel type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All fuels</SelectItem>
              <SelectItem value="petrol">Petrol</SelectItem>
              <SelectItem value="diesel">Diesel</SelectItem>
              <SelectItem value="electric">Electric</SelectItem>
              <SelectItem value="hybrid">Hybrid</SelectItem>
            </SelectContent>
          </Select>

          <Select value={transmission} onValueChange={setTransmission}>
            <SelectTrigger className="h-10 w-40 rounded-xl">
              <SelectValue placeholder="Transmission" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All</SelectItem>
              <SelectItem value="automatic">Automatic</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={`${sortBy}-${order}`}
            onValueChange={(v) => {
              const [s, o] = v.split("-");
              setSortBy(s);
              setOrder(o as "asc" | "desc");
            }}
          >
            <SelectTrigger className="h-10 w-44 rounded-xl">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="createdAt-desc">Newest first</SelectItem>
              <SelectItem value="price-asc">Price: low → high</SelectItem>
              <SelectItem value="price-desc">Price: high → low</SelectItem>
              <SelectItem value="year-desc">Year: newest</SelectItem>
              <SelectItem value="mileage-asc">Mileage: lowest</SelectItem>
            </SelectContent>
          </Select>

          {(search || brand || category || fuelType || transmission) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setBrand("");
                setCategory("");
                setFuelType("");
                setTransmission("");
              }}
              className="rounded-xl text-xs"
            >
              Clear filters
            </Button>
          )}
        </div>

        {/* Results count */}
        {!isLoading && !isError && (
          <p className="mb-4 text-sm font-semibold text-primary">
            {total} {total === 1 ? "vehicle" : "vehicles"} available
          </p>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="size-8 animate-spin" />
          </div>
        )}

        {/* Error */}
        {isError && !isLoading && (
          <p className="rounded-3xl border border-dashed border-destructive/30 bg-destructive/5 p-10 text-center text-sm text-destructive">
            Could not load listings. Please try again.
          </p>
        )}

        {/* Empty */}
        {!isLoading && !isError && listings.length === 0 && (
          <p className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-muted-foreground">
            {lang === "rw"
              ? "Nta modoka ihari ubu."
              : "No vehicles match your filters. Try adjusting the search."}
          </p>
        )}

        {/* Grid */}
        {!isLoading && !isError && listings.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listings.map((car) => (
              <SaleCarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
