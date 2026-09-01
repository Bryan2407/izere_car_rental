import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format, differenceInCalendarDays } from "date-fns";

/** Calendar-day rental days: both pickup and return day count. */
function calendarRentalDays(from: Date, to: Date): number {
  return Math.max(1, differenceInCalendarDays(to, from) + 1);
}
import { ArrowLeft, CalendarRange, Clock, Loader2, MapPin } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CarCard } from "@/components/CarCard";
import { CarDetailDialog } from "@/components/CarDetailDialog";
import { CheckoutDialog } from "@/components/CheckoutDialog";
import { useLanguage } from "@/lib/language-context";
import { availabilityApi, resolveApiAssetUrl, type ApiVehicle } from "@/lib/api";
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
      { title: "Available Cars — Izere Car Rental Rwanda" },
      {
        name: "description",
        content:
          "Browse vehicles available for your selected pickup location, dates and times. SUVs, sedans and minibuses across Rwanda.",
      },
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
    rentalType: v.rentalType === "with_driver" ? "with-driver" : "self-drive",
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

  const from = search.from ? new Date(`${search.from}T00:00:00`) : null;
  const to = search.to ? new Date(`${search.to}T00:00:00`) : null;
  const location = getLocation(search.location);

  // ── Real availability API call ──
  const { data: apiVehicles, isLoading, isError } = useQuery({
    queryKey: ["availability", search.from, search.to],
    queryFn: () => availabilityApi.getAvailable(from!, to!),
    enabled: from !== null && to !== null && to >= from,
    staleTime: 60 * 1000,
  });

  const available = (apiVehicles ?? []).map((v) =>
    apiVehicleToCar(v, lang ?? "en"),
  );

  const days = from && to ? calendarRentalDays(from, to) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader variant="solid" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-6 sm:px-6">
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
            <h1 className="text-2xl font-extrabold sm:text-3xl">{t("cars.heading")}</h1>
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
              <p className="mt-10 rounded-3xl border border-dashed border-border bg-surface p-10 text-center text-muted-foreground">
                {t("catalog.empty")}
              </p>
            )}

            {/* Results */}
            {!isLoading && !isError && available.length > 0 && (
              <>
                <p className="pb-6 pt-6 text-sm font-semibold text-primary">
                  {available.length} {t("catalog.count")}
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
