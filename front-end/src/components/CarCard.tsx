import { Fuel, Users, Cog, ArrowRight, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RentalTypeBadge } from "@/components/RentalTypeBadge";

import { formatRWF, type Car } from "@/data/cars";
import { useLanguage } from "@/lib/language-context";

export function CarCard({ car, onSelect, index }: { car: Car; onSelect: () => void; index: number }) {
  const { lang, t } = useLanguage();
  const l = lang ?? "en";
  const imageUrl = car.images[0];

  return (
    <article
      onClick={onSelect}
      className="group animate-rise card-hover flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={car.name}
            loading="lazy"
            decoding="async"
            width={600}
            height={400}
            srcSet={`${imageUrl}?w=600 600w, ${imageUrl}?w=800 800w`}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="size-8" aria-hidden="true" />
            <span className="text-sm font-medium">Image unavailable</span>
          </div>
        )}
        <span className="absolute left-4 top-4 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold backdrop-blur">
          {car.category[l]}
        </span>
        <RentalTypeBadge type={car.rentalType} lang={l} className="absolute bottom-4 left-4" />

      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <h3 className="truncate text-lg font-bold">{car.name}</h3>
          <div className="shrink-0 text-right">
            <span className="block text-lg font-extrabold text-primary">
              {formatRWF(car.pricePerDay)}
            </span>
            <span className="block text-xs text-muted-foreground">{t("car.perDay")}</span>
          </div>
        </div>

        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{car.description[l]}</p>


        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border/70 pt-4 text-center">
          <div>
            <Cog className="mx-auto size-4 text-muted-foreground" />
            <dd className="mt-1 truncate text-xs font-semibold">{car.transmission[l]}</dd>
          </div>
          <div>
            <Fuel className="mx-auto size-4 text-muted-foreground" />
            <dd className="mt-1 truncate text-xs font-semibold">{car.fuel[l]}</dd>
          </div>
          <div>
            <Users className="mx-auto size-4 text-muted-foreground" />
            <dd className="mt-1 text-xs font-semibold">
              {car.seats} {t("car.seats")}
            </dd>
          </div>
        </dl>

        <Button variant="soft" className="mt-5 w-full justify-between">
          {t("car.view")}
          <ArrowRight className="transition-transform group-hover:translate-x-1" />
        </Button>
      </div>
    </article>
  );
}
