import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Clock, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/language-context";
import { PICKUP_LOCATIONS, PREMIUM_DELIVERY_FEE } from "@/data/locations";

export type BookingSelection = {
  from: Date;
  to: Date;
  locationId: string;
  pickupTime: string;
  returnTime: string;
};

type Props = {
  onSearch: (selection: BookingSelection) => void;
};

/** 30-minute slots from 06:00 to 20:00. */
export const TIME_SLOTS: string[] = Array.from({ length: 29 }, (_, i) => {
  const minutes = 6 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </span>
  );
}

function DateField({
  label,
  value,
  onChange,
  placeholder,
  disabledBefore,
}: {
  label: string;
  value?: Date;
  onChange: (d?: Date) => void;
  placeholder: string;
  disabledBefore?: Date;
}) {
  return (
    <div className="min-w-0 space-y-2 text-left">
      <FieldLabel>{label}</FieldLabel>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="soft"
            className={cn(
              "h-12 w-full justify-start rounded-2xl px-4 font-medium",
              !value && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="shrink-0" />
            <span className="truncate">{value ? format(value, "PPP") : placeholder}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto rounded-2xl p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={onChange}
            disabled={(d) =>
              d < new Date(new Date().setHours(0, 0, 0, 0)) ||
              (disabledBefore ? d < disabledBefore : false)
            }
            initialFocus
            className={cn("pointer-events-auto p-3")}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function TimeField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="min-w-0 space-y-2 text-left">
      <FieldLabel>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-12 w-full rounded-2xl px-4 font-medium">
          <span className="flex min-w-0 items-center gap-2">
            <Clock className="size-4 shrink-0 text-muted-foreground" />
            <SelectValue placeholder={placeholder} />
          </span>
        </SelectTrigger>
        <SelectContent className="max-h-72 rounded-2xl">
          {TIME_SLOTS.map((slot) => (
            <SelectItem key={slot} value={slot}>
              {slot}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function BookingSearch({ onSearch }: Props) {
  const { t } = useLanguage();
  const [location, setLocation] = useState<string | undefined>();
  const [from, setFrom] = useState<Date | undefined>();
  const [to, setTo] = useState<Date | undefined>();
  const [pickupTime, setPickupTime] = useState<string | undefined>();
  const [returnTime, setReturnTime] = useState<string | undefined>();
  const [error, setError] = useState<"none" | "location" | "dates" | "times">("none");

  const datesLocked = !location;

  function submit() {
    if (!location) {
      setError("location");
      return;
    }
    if (!from || !to || to <= from) {
      setError("dates");
      return;
    }
    if (!pickupTime || !returnTime) {
      setError("times");
      return;
    }
    setError("none");
    onSearch({ from, to, locationId: location, pickupTime, returnTime });
  }

  const standard = PICKUP_LOCATIONS.filter((l) => l.tier === "standard");
  const premium = PICKUP_LOCATIONS.filter((l) => l.tier === "premium");

  return (
    <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-lift sm:p-7">
      <h2 className="text-xl font-bold sm:text-2xl">{t("search.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("search.subtitle")}</p>

      <section className="mt-6 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-primary">
          {t("search.secPickup")}
        </h3>

        <div className="space-y-2 text-left">
          <FieldLabel>{t("search.location")}</FieldLabel>
          <Select
            value={location}
            onValueChange={(v) => {
              setLocation(v);
              setError("none");
            }}
          >
            <SelectTrigger className="h-12 w-full rounded-2xl px-4 font-medium">
              <span className="flex min-w-0 items-center gap-2">
                <MapPin className="size-4 shrink-0 text-muted-foreground" />
                <SelectValue placeholder={t("search.locationPh")} />
              </span>
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectGroup>
                <SelectLabel>{t("search.standard")}</SelectLabel>
                {standard.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.name} · {t("search.free")}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>{t("search.premium")}</SelectLabel>
                {premium.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.name} · +{PREMIUM_DELIVERY_FEE.toLocaleString("en-US")} Frw
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div
          className={cn("transition-opacity", datesLocked && "pointer-events-none opacity-50")}
          aria-disabled={datesLocked}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <DateField
              label={t("search.pickup")}
              value={from}
              onChange={(d) => {
                setFrom(d);
                if (d && to && to <= d) setTo(undefined);
              }}
              placeholder={t("search.pick")}
            />
            <TimeField
              label={t("search.pickupTime")}
              value={pickupTime}
              onChange={setPickupTime}
              placeholder={t("search.timePh")}
            />
          </div>

          <h3 className="mt-6 text-xs font-bold uppercase tracking-widest text-primary">
            {t("search.secReturn")}
          </h3>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <DateField
              label={t("search.return")}
              value={to}
              onChange={setTo}
              placeholder={t("search.pick")}
              disabledBefore={from}
            />
            <TimeField
              label={t("search.returnTime")}
              value={returnTime}
              onChange={setReturnTime}
              placeholder={t("search.timePh")}
            />
          </div>
        </div>
      </section>

      <Button variant="hero" size="lg" className="mt-6 h-12 w-full" onClick={submit}>
        <Search />
        {t("search.cta")}
      </Button>

      {error !== "none" && (
        <p className="mt-3 text-sm font-medium text-destructive">
          {error === "location"
            ? t("search.errLocation")
            : error === "times"
              ? t("search.errTime")
              : t("search.error")}
        </p>
      )}
    </div>
  );
}
