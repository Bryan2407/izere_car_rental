import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBackButton } from "@/components/PageBackButton";
import { SiteFooter } from "@/components/SiteFooter";
import { useLanguage } from "@/lib/language-context";

const SITE_URL = "https://izerecarrental.com";
const PAGE_URL = `${SITE_URL}/about`;

const BREADCRUMB_SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "About", item: PAGE_URL },
  ],
});

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Izere Car Rental — Mission, Vision & Contact | Kigali, Rwanda" },
      {
        name: "description",
        content:
          "Learn about Izere Car Rental: our mission, vision, why customers choose us, office address at KG 7 Ave Kigali, business hours and 24/7 customer support.",
      },
      { property: "og:title", content: "About Izere Car Rental" },
      {
        property: "og:description",
        content:
          "Our mission, vision, contact details, office address and business hours for car rental across Rwanda.",
      },
      { property: "og:url", content: PAGE_URL },
      { name: "canonical", content: PAGE_URL },
    ],
  }),
  component: AboutPage,
});

const CONTENT = {
  en: {
    title: "About Izere Car Rental",
    intro:
      "Izere Car Rental is a Rwandan car rental company offering clean, well-maintained vehicles for self-drive and chauffeur-driven journeys. From short city trips in Kigali to long road trips across the provinces, we deliver the right vehicle to the pickup location you choose.",
    sections: [
      {
        h: "Our Mission",
        p: "To make reliable, affordable and transparent car rental accessible to every traveller and business in Rwanda, with clear pricing and no hidden fees.",
      },
      {
        h: "Our Vision",
        p: "To become Rwanda's most trusted mobility partner, known for premium service, well-maintained vehicles and a booking experience that takes minutes.",
      },
      {
        h: "Why Choose Us",
        list: [
          "Verified, regularly serviced vehicles with full documentation.",
          "Free delivery in Kigali, Musanze and Rubavu; nationwide premium delivery.",
          "Reserve with only a 20% deposit and pay the balance at pickup.",
          "Transparent pricing — rental cost, delivery fee and totals shown before payment.",
          "24/7 road support throughout your rental period.",
        ],
      },
      {
        h: "Contact Information",
        list: ["Phone: +250 783853498", "Email: izererental@gmail.com", "Instagram: @izere_car_rental_rwanda"],
      },
      { h: "Office Address", p: "KG 7 Ave, Kigali, Rwanda." },
      {
        h: "Business Hours",
        list: ["Monday – Saturday: 07:00 – 20:00", "Sunday & public holidays: 08:00 – 18:00"],
      },
      {
        h: "Customer Support",
        p: "Our support team answers booking questions, delivery arrangements and roadside assistance requests. Emergency road support is available 24/7 for active rentals.",
      },
    ],
  },
  rw: {
    title: "Ibyerekeye Izere Car Rental",
    intro:
      "Izere Car Rental ni ikigo cy'u Rwanda gikodesha imodoka zisukuye kandi zifite ubuziranenge, zaba izo utwara wenyine cyangwa izifite umushoferi. Kuva ku ngendo ngufi i Kigali kugeza ku ngendo ndende mu ntara, tukugezaho imodoka aho wahisemo.",
    sections: [
      {
        h: "Intego yacu",
        p: "Gutuma gukodesha imodoka byizewe, bihendutse kandi bisobanutse bigerwaho na buri mugenzi n'ikigo mu Rwanda, ibiciro bisobanutse nta mafaranga ahishe.",
      },
      {
        h: "Icyerekezo cyacu",
        p: "Kuba umufatanyabikorwa wizewe cyane mu bijyanye n'urugendo mu Rwanda, tuzwiho serivisi nziza, imodoka zitunganyijwe neza no kwiyandikisha bifata iminota mike.",
      },
      {
        h: "Impamvu wadutoranya",
        list: [
          "Imodoka zizewe, zisuzumwa buri gihe kandi zifite impapuro zose.",
          "Kuzana imodoka ku buntu i Kigali, Musanze na Rubavu; ahandi hose ku giciro cya premium.",
          "Wibikira imodoka wishyuye 20% gusa, asigaye ukayishyura ufata imodoka.",
          "Ibiciro bisobanutse — igiciro cyo gukodesha, kuyigeza n'igiteranyo bigaragara mbere yo kwishyura.",
          "Ubufasha ku muhanda 24/7 mu gihe cyose cy'ubukode.",
        ],
      },
      {
        h: "Aho utugeraho",
        list: ["Telefone: +250 783853498", "Imeyili: izererental@gmail.com", "Instagram: @izere_car_rental_rwanda"],
      },
      { h: "Aderesi y'ibiro", p: "KG 7 Ave, Kigali, u Rwanda." },
      {
        h: "Amasaha y'akazi",
        list: ["Kuwa mbere – Kuwa gatandatu: 07:00 – 20:00", "Ku cyumweru n'iminsi mikuru: 08:00 – 18:00"],
      },
      {
        h: "Serivisi ku bakiriya",
        p: "Itsinda ryacu risubiza ibibazo by'ubukode, gahunda zo kugeza imodoka n'ubufasha ku muhanda. Ubutabazi bwihuse buboneka 24/7 ku bakodesheje.",
      },
    ],
  },
} as const;

function AboutPage() {
  const { lang } = useLanguage();
  const c: {
    title: string;
    intro: string;
    sections: readonly { h: string; p?: string; list?: readonly string[] }[];
  } = CONTENT[lang ?? "en"];


  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
          <span aria-hidden>/</span>
          <span className="text-foreground font-medium">About</span>
        </nav>
        <PageBackButton />
        <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">{c.title}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{c.intro}</p>

        <div className="mt-10 space-y-8">
          {c.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-xl font-semibold text-foreground">{s.h}</h2>
              {"p" in s && s.p ? (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.p}</p>
              ) : null}
              {"list" in s && s.list ? (
                <ul className="mt-3 space-y-2">
                  {s.list.map((item) => (
                    <li key={item} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        {/* Internal links */}
        <div className="mt-12 flex flex-wrap gap-4 border-t border-border/60 pt-8 text-sm">
          <Link to="/" className="text-primary font-semibold underline-offset-2 hover:underline">
            ← Back to home
          </Link>
          <Link to="/policies" className="text-muted-foreground underline-offset-2 hover:underline hover:text-foreground">
            Policies & Terms
          </Link>
          <Link to="/cars-for-sale" className="text-muted-foreground underline-offset-2 hover:underline hover:text-foreground">
            Cars for Sale
          </Link>
        </div>
      </main>
      <SiteFooter />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: BREADCRUMB_SCHEMA }}
      />
    </div>
  );
}
