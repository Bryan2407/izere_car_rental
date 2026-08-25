import { useState } from "react";
import { Check, Cog, Fuel, Users, Calendar, Briefcase, DoorOpen, Snowflake, Gauge, Car as CarIcon, ImageOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RentalTypeBadge } from "@/components/RentalTypeBadge";

import { formatRWF, type Car } from "@/data/cars";
import { useLanguage } from "@/lib/language-context";

export function CarDetailDialog({
  car,
  open,
  onOpenChange,
  onRent,
}: {
  car: Car | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onRent: () => void;
}) {
  const { lang, t } = useLanguage();
  const l = lang ?? "en";
  const [active, setActive] = useState(0);

  if (!car) return null;

  const activeImage = car.images[active];

  const specs = [
    { icon: Cog, label: t("car.transmission"), value: car.transmission[l] },
    { icon: Fuel, label: t("car.fuel"), value: car.fuel[l] },
    { icon: Users, label: t("car.seats"), value: String(car.seats) },
    { icon: Calendar, label: t("detail.year"), value: String(car.year) },
    { icon: CarIcon, label: t("detail.category"), value: car.category[l] },
    { icon: DoorOpen, label: t("detail.doors"), value: String(car.doors) },
    { icon: Briefcase, label: t("detail.luggage"), value: String(car.luggage) },
    { icon: Gauge, label: t("detail.consumption"), value: car.consumption },
    { icon: Snowflake, label: t("detail.ac"), value: car.airConditioning ? "✓" : "—" },
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setActive(0);
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-hidden rounded-3xl p-0">
        <ScrollArea className="max-h-[92vh]">
          <div className="relative aspect-[16/10] w-full bg-surface sm:aspect-[16/8]">
            {activeImage ? (
              <img
                src={activeImage}
                alt={`${car.name} — ${active + 1}`}
                loading="lazy"
                width={1200}
                height={800}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
                <ImageOff className="size-10" aria-hidden="true" />
                <span className="text-sm font-medium">Image unavailable</span>
              </div>
            )}
            <RentalTypeBadge type={car.rentalType} lang={l} size="lg" className="absolute bottom-4 left-4" />
          </div>


          <div className="flex gap-3 overflow-x-auto px-6 pt-4">
            {car.images.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={() => setActive(i)}
                className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                  i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={img}
                  alt=""
                  loading="lazy"
                  width={1200}
                  height={800}
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>

          <div className="p-6">
            <DialogHeader className="text-left">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                <div className="min-w-0">
                  <DialogTitle className="truncate text-2xl font-bold sm:text-3xl">
                    {car.name}
                  </DialogTitle>
                  <DialogDescription className="mt-1">{car.category[l]}</DialogDescription>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block text-2xl font-extrabold text-primary">
                    {formatRWF(car.pricePerDay)}
                  </span>
                  <span className="text-xs text-muted-foreground">{t("car.perDay")}</span>
                </div>
              </div>
            </DialogHeader>

            <section className="mt-6">
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                {t("detail.specs")}
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {specs.map((s) => (
                  <div
                    key={s.label}
                    className="flex min-w-0 items-center gap-3 rounded-2xl bg-surface p-3"
                  >
                    <s.icon className="size-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <dt className="truncate text-[11px] text-muted-foreground">{s.label}</dt>
                      <dd className="truncate text-sm font-semibold">{s.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </section>

            <section className="mt-6">
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                {t("detail.description")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/85">
                {car.description[l]}
              </p>
            </section>

            <section className="mt-6">
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                {t("detail.features")}
              </h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {car.features[l].map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="min-w-0">{f}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-6 rounded-2xl border border-border/70 bg-surface p-4">
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                {t("detail.conditions")}
              </h3>
              <ul className="mt-3 space-y-2">
                {car.conditions[l].map((c) => (
                  <li key={c} className="flex items-start gap-2 text-sm text-foreground/85">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" />
                    <span className="min-w-0">{c}</span>
                  </li>
                ))}
              </ul>
            </section>

            <Button variant="hero" size="lg" className="mt-6 w-full" onClick={onRent}>
              {t("detail.rentNow")}
            </Button>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
