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
  MessageCircle,
  Phone,
  Settings2,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { carSalesApi, saleCategoriesApi, resolveApiAssetUrl, type ApiCarSale } from "@/lib/api";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/cars-for-sale")({
  head: () => ({
    meta: [
      { title: "Cars for Sale in Rwanda — Izere Car Rental" },
      {
        name: "description",
        content:
          "Browse quality pre-owned vehicles for sale across Rwanda. Filter by brand, price, fuel type and transmission. Kigali and nationwide.",
      },
      { property: "og:title", content: "Cars for Sale in Rwanda — Izere Car Rental" },
      { property: "og:description", content: "Quality pre-owned vehicles for sale in Rwanda. Browse SUVs, sedans and more with transparent pricing." },
      { property: "og:url", content: "https://izerecarrental.com/cars-for-sale" },
      { name: "canonical", content: "https://izerecarrental.com/cars-for-sale" },
    ],
  }),
  component: CarsForSalePage,
});

// ── Constants ─────────────────────────────────────────────────────────────────
const COMPANY_PHONE = "+250783853493";
const COMPANY_PHONE_DISPLAY = "+250 783 853 493";
const COMPANY_WHATSAPP = "250783853493";

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatRWF(n: number) {
  return `${new Intl.NumberFormat("en-RW").format(Math.round(n))} RWF`;
}

// ── Contact Modal ─────────────────────────────────────────────────────────────
function ContactModal({
  open,
  onClose,
  carName,
  isRw,
}: {
  open: boolean;
  onClose: () => void;
  carName: string;
  isRw: boolean;
}) {
  const waText = encodeURIComponent(
    isRw
      ? `Muraho! Ndashaka kugura iyi modoka: ${carName}. Mwambwire amakuru menshi.`
      : `Hello! I'm interested in buying: ${carName}. Please send me more details.`,
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm rounded-3xl border-border/60 p-0 overflow-hidden">
        {/* Header */}
        <div className="bg-ink px-6 py-6 text-center text-ink-foreground">
          <DialogTitle className="text-xl font-bold">
            {isRw ? "Twandikire cyangwa Tuhamagare" : "Get in Touch"}
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm text-ink-foreground/70">
            {isRw
              ? `Twandikire kuri ${carName}`
              : `Contact us about the ${carName}`}
          </DialogDescription>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-2 gap-4 p-6">
          {/* Call card */}
          <a
            href={`tel:${COMPANY_PHONE}`}
            className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-5 text-center transition-all hover:border-primary hover:bg-primary/5 hover:shadow-soft"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 transition-colors group-hover:bg-primary/20">
              <Phone className="size-6 text-primary" />
            </span>
            <span>
              <span className="block text-sm font-bold">
                {isRw ? "Hamagara" : "Call us"}
              </span>
              <span className="mt-0.5 block text-[11px] text-muted-foreground">
                {COMPANY_PHONE_DISPLAY}
              </span>
            </span>
          </a>

          {/* WhatsApp card */}
          <a
            href={`https://wa.me/${COMPANY_WHATSAPP}?text=${waText}`}
            target="_blank"
            rel="noreferrer noopener"
            className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-5 text-center transition-all hover:border-[#25D366] hover:bg-[#25D366]/5 hover:shadow-soft"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#25D366]/10 transition-colors group-hover:bg-[#25D366]/20">
              <MessageCircle className="size-6 text-[#25D366]" />
            </span>
            <span>
              <span className="block text-sm font-bold">WhatsApp</span>
              <span className="mt-0.5 block text-[11px] text-muted-foreground">
                {isRw ? "Ohereza ubutumwa" : "Send message"}
              </span>
            </span>
          </a>
        </div>

        <div className="px-6 pb-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border border-border/70 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface"
          >
            {isRw ? "Funga" : "Close"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Car Detail Modal ──────────────────────────────────────────────────────────
function CarDetailModal({
  car,
  onClose,
  isRw,
}: {
  car: ApiCarSale | null;
  onClose: () => void;
  isRw: boolean;
}) {
  const [activeImg, setActiveImg] = useState(0);
  const [contactOpen, setContactOpen] = useState(false);

  if (!car) return null;

  const displayName = `${car.year} ${car.brand} ${car.model ?? car.vehicleModel ?? ""}`.trim();

  const orderedImages =
    car.images.length > 0
      ? [
          ...car.images.filter((i) => i.isPrimary),
          ...car.images.filter((i) => !i.isPrimary),
        ]
      : [];

  const currentImg = orderedImages[activeImg];

  const specs = [
    { label: isRw ? "Umwaka" : "Year", value: String(car.year) },
    {
      label: isRw ? "Kilometero" : "Mileage",
      value:
        car.mileage !== undefined
          ? `${car.mileage.toLocaleString("en-RW")} km`
          : "—",
    },
    { label: isRw ? "Lisansi" : "Fuel", value: car.fuelType },
    { label: isRw ? "Vitesse" : "Transmission", value: car.transmission },
    ...(car.engine ? [{ label: isRw ? "Injini" : "Engine", value: car.engine }] : []),
    ...(car.color ? [{ label: isRw ? "Ibara" : "Color", value: car.color }] : []),
    ...(car.seats ? [{ label: isRw ? "Intebe" : "Seats", value: String(car.seats) }] : []),
    ...(car.doors ? [{ label: isRw ? "Inzugi" : "Doors", value: String(car.doors) }] : []),
    { label: isRw ? "Aho iherereye" : "Location", value: car.location },
  ];

  return (
    <>
      <Dialog open={!!car} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-3xl w-full rounded-3xl border-border/60 p-0 overflow-hidden max-h-[92vh] flex flex-col">
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-10 flex size-8 items-center justify-center rounded-full bg-background/80 backdrop-blur text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>

          <div className="overflow-y-auto flex-1">
            {/* Image gallery */}
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface">
              {currentImg ? (
                <img
                  src={resolveApiAssetUrl(currentImg.url)}
                  alt={displayName}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Car className="size-20 text-muted-foreground/20" />
                </div>
              )}

              {/* Status badges */}
              {car.category && (
                <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-ink/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink-foreground backdrop-blur">
                  {car.category}
                </span>
              )}
              {car.featured && (
                <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gold-foreground">
                  Featured
                </span>
              )}
              {car.status === "sold" && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                  <span className="rounded-full bg-destructive px-5 py-2 text-sm font-extrabold uppercase text-white">
                    {isRw ? "Agurishijwe" : "Sold"}
                  </span>
                </div>
              )}
            </div>

            {/* Thumbnail strip */}
            {orderedImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto px-4 pt-3 pb-1">
                {orderedImages.map((img, i) => (
                  <button
                    key={img.publicId}
                    type="button"
                    onClick={() => setActiveImg(i)}
                    className={`h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      i === activeImg
                        ? "border-primary"
                        : "border-transparent opacity-60 hover:opacity-100"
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

            <div className="grid gap-6 p-6 lg:grid-cols-[1fr_280px]">
              {/* Left — title + specs */}
              <div className="space-y-4">
                <div>
                  {car.category && (
                    <p className="text-xs font-bold uppercase tracking-widest text-primary">
                      {car.category}
                    </p>
                  )}
                  <DialogTitle className="mt-1 text-2xl font-extrabold">
                    {displayName}
                  </DialogTitle>
                  <DialogDescription className="mt-2 text-2xl font-extrabold text-primary">
                    {formatRWF(car.price)}
                  </DialogDescription>
                </div>

                {/* Quick spec pills */}
                <div className="flex flex-wrap gap-2">
                  {car.mileage !== undefined && (
                    <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                      <Gauge className="size-3.5 text-primary" />
                      {car.mileage.toLocaleString("en-RW")} km
                    </span>
                  )}
                  <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold capitalize">
                    <Fuel className="size-3.5 text-primary" />
                    {car.fuelType}
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold capitalize">
                    <Settings2 className="size-3.5 text-primary" />
                    {car.transmission}
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-surface px-3 py-1.5 text-xs font-semibold">
                    <MapPin className="size-3.5 text-primary" />
                    {car.location}
                  </span>
                </div>

                {/* Spec table */}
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

                {/* Description */}
                {car.description && (
                  <div className="rounded-2xl border border-border/70 bg-card p-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      {isRw ? "Ibisobanuro" : "Description"}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                      {car.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Right — contact CTA */}
              <div className="flex flex-col gap-3 lg:pt-2">
                <div className="rounded-3xl border border-primary/20 bg-primary/5 p-5">
                  <p className="font-bold">
                    {isRw ? "Urishaka iyi modoka?" : "Interested in this vehicle?"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {isRw
                      ? "Twandikire cyangwa tuhamagare kugira ngo ubone amakuru menshi."
                      : "Reach out to us for more information or to arrange a viewing."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-sm text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <Phone className="size-4" />
                    {isRw ? "Twandikire" : "Contact us"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Contact sub-modal */}
      <ContactModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        carName={displayName}
        isRw={isRw}
      />
    </>
  );
}

// ── Sale Car Card ─────────────────────────────────────────────────────────────
function SaleCarCard({
  car,
  index,
  onViewDetails,
}: {
  car: ApiCarSale;
  index: number;
  onViewDetails: (car: ApiCarSale) => void;
}) {
  const primaryImg =
    car.images.find((i) => i.isPrimary)?.url ?? car.images[0]?.url;
  const displayName = `${car.brand} ${car.model ?? car.vehicleModel ?? ""}`.trim();

  return (
    <div
      className="animate-rise group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card transition-shadow hover:shadow-lift"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        {primaryImg ? (
          <img
            src={resolveApiAssetUrl(primaryImg)}
            alt={displayName}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center">
            <Car className="size-12 text-muted-foreground/20" />
          </div>
        )}
        {/* Badges */}
        {car.category && (
          <span className="absolute left-2 top-2 rounded-full border border-white/20 bg-ink/70 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ink-foreground backdrop-blur">
            {car.category}
          </span>
        )}
        {car.featured && (
          <span className="absolute right-2 top-2 rounded-full bg-gold px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-gold-foreground">
            Featured
          </span>
        )}
        {car.status === "sold" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="rounded-full bg-destructive px-4 py-1.5 text-xs font-extrabold uppercase text-white">
              Sold
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            {car.year}
          </p>
          <h3 className="mt-0.5 line-clamp-1 text-sm font-extrabold leading-snug">
            {displayName}
          </h3>
          <p className="mt-0.5 text-base font-extrabold text-primary">{formatRWF(car.price)}</p>
        </div>

        {/* Specs row — 2×2 grid on small screens */}
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
          {car.mileage !== undefined && (
            <span className="flex items-center gap-1 truncate">
              <Gauge className="size-3 shrink-0" />
              {car.mileage.toLocaleString("en-RW")} km
            </span>
          )}
          <span className="flex items-center gap-1 capitalize truncate">
            <Fuel className="size-3 shrink-0" />
            {car.fuelType}
          </span>
          <span className="flex items-center gap-1 capitalize truncate">
            <Settings2 className="size-3 shrink-0" />
            {car.transmission}
          </span>
          <span className="flex items-center gap-1 truncate">
            <MapPin className="size-3 shrink-0" />
            {car.location}
          </span>
        </div>

        {/* CTA */}
        <div className="mt-auto pt-1">
          <button
            type="button"
            onClick={() => onViewDetails(car)}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-surface text-xs font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground border border-border/70 hover:border-primary"
          >
            View details
            <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
function CarsForSalePage() {
  const { lang } = useLanguage();
  const isRw = lang === "rw";

  const [fuelType, setFuelType] = useState("all");
  const [transmission, setTransmission] = useState("all");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt-desc");
  const [selectedCar, setSelectedCar] = useState<ApiCarSale | null>(null);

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

        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
          <span aria-hidden>/</span>
          <span className="text-foreground font-medium">{isRw ? "Imodoka Zigurishwa" : "Cars for Sale"}</span>
        </nav>

        <h1 className="text-2xl font-extrabold sm:text-3xl">
          {isRw ? "Imodoka Zigurishwa" : "Cars for Sale"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isRw
            ? "Shakisha imodoka nziza mu Rwanda"
            : "Browse quality vehicles available for purchase across Rwanda"}
        </p>

        {/* Filter bar */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto rounded-2xl border border-border/70 bg-card px-3 py-2.5 shadow-card sm:flex-wrap sm:rounded-3xl sm:px-4 sm:py-3">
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

        {/* Grid */}
        {!isLoading && !isError && listings.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {listings.map((car, i) => (
              <SaleCarCard
                key={car.id}
                car={car}
                index={i}
                onViewDetails={setSelectedCar}
              />
            ))}
          </div>
        )}
      </main>

      <SiteFooter />

      {/* Detail modal */}
      <CarDetailModal
        car={selectedCar}
        onClose={() => setSelectedCar(null)}
        isRw={isRw}
      />
    </div>
  );
}
