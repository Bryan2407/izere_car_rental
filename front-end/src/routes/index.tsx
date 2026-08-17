import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Headphones, MapPin, ShieldCheck, Tag } from "lucide-react";

import heroImage from "@/assets/hero-rwanda.jpg";
import { BookingSearch, type BookingSelection } from "@/components/BookingSearch";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Izere Car Rental — Car Rental in Rwanda | Book with 20% Deposit" },
      {
        name: "description",
        content:
          "Rent clean, verified cars across Rwanda. Pick your location, dates and times, and reserve with only a 20% deposit.",
      },
      { property: "og:title", content: "Izere Car Rental — Car Rental in Rwanda" },
      {
        property: "og:description",
        content:
          "Self-drive and chauffeur car rental in Kigali and across Rwanda. Book in two minutes with a 20% reservation deposit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  function handleSearch(s: BookingSelection) {
    navigate({
      to: "/cars",
      search: {
        from: s.from.toISOString().slice(0, 10),
        to: s.to.toISOString().slice(0, 10),
        location: s.locationId,
        pickupTime: s.pickupTime,
        returnTime: s.returnTime,
      },
    });
  }

  const stats = [
    { icon: ShieldCheck, label: t("hero.stat1") },
    { icon: MapPin, label: t("hero.stat2") },
    { icon: Headphones, label: t("hero.stat3") },
    { icon: BadgeCheck, label: t("hero.stat4") },
    { icon: Tag, label: t("hero.stat5") },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Mobile: no hero image, booking card first. */}
      <div className="md:hidden">
        <SiteHeader variant="solid" />
        <main className="mx-auto w-full max-w-xl px-4 pb-14 pt-4">
          <h1 className="text-2xl font-extrabold leading-tight">{t("hero.title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("hero.subtitle")}</p>
          <div className="mt-5">
            <BookingSearch onSearch={handleSearch} />
          </div>
          <ul className="mt-6 grid gap-2 text-sm text-muted-foreground">
            {stats.map((s) => (
              <li key={s.label} className="flex min-w-0 items-center gap-2">
                <s.icon className="size-4 shrink-0 text-primary" />
                <span className="min-w-0">{s.label}</span>
              </li>
            ))}
          </ul>
        </main>
      </div>

      {/* Desktop / tablet: full hero. */}
      <div className="hidden md:block">
        <SiteHeader variant="overlay" />
        <section className="relative isolate">
          <img
            src={heroImage}
            alt="SUV parked on a hilltop road overlooking the green hills of Rwanda"
            width={1920}
            height={1088}
            className="absolute inset-0 -z-10 size-full object-cover"
          />
          <div className="gradient-hero-overlay absolute inset-0 -z-10" />

          <div className="mx-auto max-w-6xl px-8 pb-8 pt-[120px] lg:pt-[168px]">
            <div className="animate-rise max-w-2xl">
              <span className="inline-flex rounded-full border border-ink-foreground/25 bg-ink-foreground/10 px-4 py-1.5 text-xs font-semibold text-ink-foreground backdrop-blur">
                {t("hero.badge")}
              </span>
              <h1 className="mt-5 text-5xl font-extrabold leading-tight text-ink-foreground lg:text-6xl">
                {t("hero.title")}
              </h1>
              <p className="mt-4 max-w-xl text-lg text-ink-foreground/80">{t("hero.subtitle")}</p>

            </div>

            <ul className="animate-rise mt-7 flex flex-wrap gap-x-6 gap-y-3 text-lg font-medium text-ink-foreground/85">
              {stats.map((s) => (
                <li key={s.label} className="flex min-w-0 items-center gap-2">
                  <s.icon className="size-5 shrink-0 text-gold" />
                  <span className="whitespace-nowrap">{s.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mx-auto max-w-4xl px-8 pb-20">
            <div className="animate-rise" style={{ animationDelay: "120ms" }}>
              <BookingSearch onSearch={handleSearch} />
            </div>
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  );
}
