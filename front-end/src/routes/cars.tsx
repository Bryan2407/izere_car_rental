import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format, differenceInCalendarDays } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarRange, Clock, LayoutGrid, Loader2, MapPin } from "lucide-react";

/** Calendar-day rental days: both pickup and return day count. */
function calendarRentalDays(from: Date, to: Date): number {
  return Math.max(1, differenceInCalendarDays(to, from) + 1);
}

import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CarCard } from "@/components/CarCard";
import { CarDetailDialog } from "@/components/CarDetailDialog";
import { CheckoutDialog } from "@/components/CheckoutDialog";
import { useLanguage } from "@/lib/language-context";
import { availabilityApi, vehicleCategoriesApi, resolveApiAssetUrl, type ApiVehicle } from "@/lib/api";
import { getLocation } from "@/data/locations";
import type { Car } from "@/data/cars";
import type { Lang } from "@/lib/i18n";

type CarsSearch = {
  from: string;
  to: string;
  location: string;
  pickupTime: string;
  returnTime: string;
};

export const Route = createFileRoute("/cars")({
  validateSearch: (search: Record<string, unknown>): CarsSearch => ({
    from: String(search["from"] ?? ""),
    to: String(search["to"] ?? ""),
    location: String(search["location"] ?? ""),
    pickupTime: String(search["pickupTime"] ?? ""),
    returnTime: String(search["returnTime"] ?? ""),
  }),
  head: () => ({
    meta: [
      { title: "Available Cars for Rent — Izere Car Rental Rwanda" },
      {
        name: "description",
        content:
          "Browse SUVs, sedans and minibuses available for your selected dates and pickup location across Rwanda. Reserve with only a 20% deposit.",
      },
      { property: "og:title", content: "Available Cars for Rent — Izere Car Rental" },
      { property: "og:description", content: "Browse available vehicles for your rental dates in Rwanda. Self-drive and chauffeur options." },
      { property: "og:url", content: "https://izerecarrental.com/cars" },
      { name: "canonical", content: "https://izerecarrental.com/cars" },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: CarsPage,
});

/**
 * Maps a backend ApiVehicle to the frontend Car type so existing
 * CarCard and CarDetailDialog components work without changes.
 */
function apiVehicleToCar(v: ApiVehicle, lang: Lang): Car {
  const name = `${v.brand} ${v.vehicleModel ?? v.model ?? ""}`.trim();
  const primaryImage = v.images.find((image) => image.isPrimary);
  const orderedImages = primaryImage
    ? [primaryImage, ...v.images.filter((image) => image.publicId !== primaryImage.publicId)]
    : v.images;

  return {
    id: v.id,
    rentalType: v.rentalType === "with_driver" ? "with-driver" : v.rentalType === "both" ? "both" : "self-drive",
    name,
    pricePerDay: v.dailyPrice,
    transmission: { en: v.transmission, rw: v.transmission },
    fuel: { en: v.fuelType, rw: v.fuelType },
    seats: v.seats,
    year: v.year,
    category: { en: v.category ?? v.fuelType, rw: v.category ?? v.fuelType },
    doors: v.doors,
    luggage: v.luggage ?? 2,
    drivetrain: { en: "—", rw: "—" },
    consumption: v.consumption ?? "—",
    airConditioning: v.airConditioning ?? true,
    // CarCard displays `images[0]`, so ensure the admin-selected cover is
    // always the first image shown in the public catalogue and detail modal.
    images: orderedImages.map((image) => resolveApiAssetUrl(image.url)),
    description: {
      en: v.description ?? `${name} — ${v.year}`,
      rw: v.description ?? `${name} — ${v.year}`,
    },
    features: {
      en: v.features ?? [],
      rw: v.features ?? [],
    },
    // Fixed rental conditions — same for all vehicles, both languages
    conditions: {
      en: [
        "Minimum age 21 with a valid driving licence held for 1+ years.",
        "National ID or passport required at pick-up.",
        "Fuel policy: same-to-same — return with the same fuel level.",
        "250 km per day included, extra km billed at 300 RWF.",
        "Travel outside Rwanda requires prior written approval.",
        "20% deposit is non-refundable in case of a no-show.",
      ],
      rw: [
        "Ugomba kuba ufite nibura imyaka 21 n'uruhushya rwo gutwara rumaze nibura umwaka 1.",
        "Indangamuntu cyangwa pasiporo bisabwa igihe ufata imodoka.",
        "Lisansi: uyigarura ifite urugero rumwe wayifatanye.",
        "Km 250 ku munsi zirimo; iziyongera zishyurwa 300 RWF kuri buri km.",
        "Kujya hanze y'u Rwanda bisaba uruhushya rwanditse mbere.",
        "Ingwate ya 20% ntisubizwa nutaza ku munsi wemeranyijweho.",
      ],
    },
    bookedRanges: [], // availability is handled by the backend
  };
}

function CarsPage() {
  const { t, lang } = useLanguage();
  const search = Route.useSearch();
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null); // null = all

  // On mount: read the category the customer chose in the welcome modal
  // and pre-select it. If they chose "all" or nothing, show everything.
  useEffect(() => {
    const stored = typeof sessionStorage !== "undefined"
      ? sessionStorage.getItem("izere.category")
      : null;
    if (stored && stored !== "all") {
      setSelectedCategory(stored);
    }
  }, []);

  const from = search.from ? new Date(`${search.from}T00:00:00`) : null;
  const to = search.to ? new Date(`${search.to}T00:00:00`) : null;
  const location = getLocation(search.location);

  // ── Categories (for filter bar) ──
  const { data: categories = [] } = useQuery({
    queryKey: ["vehicle-categories"],
    queryFn: vehicleCategoriesApi.list,
    staleTime: 5 * 60 * 1000,
  });

  // ── Real availability API call ──
  const { data: apiVehicles, isLoading, isError } = useQuery({
    queryKey: ["availability", search.from, search.to],
    queryFn: () => availabilityApi.getAvailable(from!, to!),
    enabled: from !== null && to !== null && to >= from,
    staleTime: 60 * 1000,
  });

  const allAvailable = (apiVehicles ?? []).map((v) => apiVehicleToCar(v, lang ?? "en"));

  // Filter by selected category (matches vehicle.category field, case-insensitive)
  const available = selectedCategory
    ? allAvailable.filter((car) =>
        car.category[lang ?? "en"]?.toLowerCase() === selectedCategory.toLowerCase()
      )
    : allAvailable;

  const days = from && to ? calendarRentalDays(from, to) : 0;
  const isRw = lang === "rw";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="solid" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-6 sm:px-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/">Home</Link>
          <span aria-hidden>/</span>
          <span className="text-foreground font-medium">Available Cars</span>
        </nav>
        <Button asChild variant="soft" className="mb-6">
          <Link to="/">
            <ArrowLeft className="size-4" />
            {t("cars.back")}
          </Link>
        </Button>

        {!from || !to ? (
          <p className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-muted-foreground">
            {t("catalog.subtitle")}
          </p>
        ) : (
          <>
            {/* Title row + category filter */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <h1 className="text-2xl font-extrabold sm:text-3xl">{t("cars.heading")}</h1>

              {/* Category filter — only shown when categories exist */}
              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <LayoutGrid className="size-3.5" />
                    {isRw ? "Ubwoko" : "Category"}
                  </span>
                  {/* "All" pill */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(null);
                      if (typeof sessionStorage !== "undefined") {
                        sessionStorage.setItem("izere.category", "all");
                      }
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                      selectedCategory === null
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-surface text-foreground hover:border-primary/60 hover:bg-secondary"
                    }`}
                  >
                    {isRw ? "Yose" : "All"}
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        const next = selectedCategory === cat.name ? null : cat.name;
                        setSelectedCategory(next);
                        if (typeof sessionStorage !== "undefined") {
                          sessionStorage.setItem("izere.category", next ?? "all");
                        }
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                        selectedCategory === cat.name
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-surface text-foreground hover:border-primary/60 hover:bg-secondary"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex min-w-0 items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                {location?.name ?? "—"}
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <CalendarRange className="size-4 shrink-0" />
                {format(from, "dd MMM yyyy")} → {format(to, "dd MMM yyyy")} · {days}{" "}
                {days === 1 ? t("catalog.day") : t("catalog.days")}
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <Clock className="size-4 shrink-0" />
                {search.pickupTime} → {search.returnTime}
              </span>
            </div>

            {/* Loading state */}
            {isLoading && (
              <div className="mt-16 flex flex-col items-center gap-3 text-muted-foreground">
                <Loader2 className="size-8 animate-spin" />
                <p className="text-sm">Checking availability…</p>
              </div>
            )}

            {/* Error state */}
            {isError && !isLoading && (
              <p className="mt-10 rounded-3xl border border-dashed border-destructive/30 bg-destructive/5 p-10 text-center text-sm text-destructive">
                Could not load available vehicles. Please try again or contact support.
              </p>
            )}

            {/* Empty state */}
            {!isLoading && !isError && available.length === 0 && (
              <div className="mt-10 rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-muted-foreground">
                <p>{selectedCategory ? (isRw ? `Nta modoka yo ubwoko "${selectedCategory}" ihari muri ayo matariki.` : `No "${selectedCategory}" vehicles available for these dates.`) : t("catalog.empty")}</p>
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(null);
                      if (typeof sessionStorage !== "undefined") {
                        sessionStorage.setItem("izere.category", "all");
                      }
                    }}
                    className="mt-3 text-sm font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    {isRw ? "Erekana imodoka zose" : "Show all vehicles"}
                  </button>
                )}
              </div>
            )}

            {/* Results */}
            {!isLoading && !isError && available.length > 0 && (
              <>
                <p className="pb-6 pt-6 text-sm font-semibold text-primary">
                  {available.length} {t("catalog.count")}
                  {selectedCategory && (
                    <span className="ml-2 font-normal text-muted-foreground">
                      · {selectedCategory}
                    </span>
                  )}
                </p>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {available.map((car, i) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      index={i}
                      onSelect={() => {
                        setSelectedCar(car);
                        setDetailOpen(true);
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>

      <SiteFooter />

      <CarDetailDialog
        car={selectedCar}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onRent={() => {
          setDetailOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutDialog
        car={selectedCar}
        from={from}
        to={to}
        locationId={search.location}
        pickupTime={search.pickupTime}
        returnTime={search.returnTime}
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
      />
    </div>
  );
}
