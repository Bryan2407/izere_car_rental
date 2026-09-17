import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBackButton } from "@/components/PageBackButton";
import { SiteFooter } from "@/components/SiteFooter";
import { useLanguage } from "@/lib/language-context";

const SITE_URL = "https://izerecarrental.com";
const PAGE_URL = `${SITE_URL}/policies`;

const BREADCRUMB_SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Policies & Terms", item: PAGE_URL },
  ],
});

export const Route = createFileRoute("/policies")({
  head: () => ({
    meta: [
      { title: "Policies & Terms — Izere Car Rental Rwanda" },
      {
        name: "description",
        content:
          "Terms & conditions, privacy, booking, cancellation, refund and deposit policies plus customer responsibilities for Izere Car Rental in Rwanda.",
      },
      { property: "og:title", content: "Policies & Terms — Izere Car Rental" },
      {
        property: "og:description",
        content:
          "Read the booking, cancellation, refund and deposit policies that apply to every Izere Car Rental reservation in Rwanda.",
      },
      { property: "og:url", content: PAGE_URL },
      { name: "canonical", content: PAGE_URL },
    ],
  }),
  component: PoliciesPage,
});

const CONTENT = {
  en: {
    title: "Policies & Terms",
    intro:
      "These policies apply to every reservation made with Izere Car Rental. Please read them before confirming your booking.",
    sections: [
      {
        h: "Terms & Conditions",
        list: [
          "The renter must be at least 21 years old and hold a valid driving licence held for at least one year.",
          "A valid national ID or passport must be presented at pickup.",
          "Vehicles may only be driven by the drivers named on the rental agreement.",
          "Vehicles may not be used for racing, towing, subletting or any unlawful activity.",
        ],
      },
      {
        h: "Privacy Policy",
        list: [
          "We collect only the details needed to process your booking: name, phone number, pickup location, dates and times.",
          "Your data is never sold. It is shared only with partners strictly required to deliver the vehicle.",
          "You may request correction or deletion of your data by contacting izererental@gmail.com.",
        ],
      },
      {
        h: "Booking Policy",
        list: [
          "A booking is confirmed once the 20% reservation deposit is received.",
          "Rental prices are per 24-hour day, calculated from your selected pickup date and time.",
          "Premium delivery locations carry an additional 25,000 Frw delivery fee shown before payment.",
          "The remaining 80% balance is payable at pickup.",
        ],
      },
      {
        h: "Cancellation Policy",
        list: [
          "Cancellations must be requested by phone or email before the pickup date and time.",
          "Reservation deposits are not returned for cancellations or no-shows.",
          "Date changes are subject to vehicle availability and must be requested at least 24 hours in advance.",
        ],
      },
      {
        h: "Refund Policy",
        list: [
          "If Izere Car Rental cannot supply a vehicle, the full deposit is refunded.",
          "Approved refunds are processed within 7 business days to the original payment method.",
          "Unused rental days after pickup are not refundable.",
        ],
      },
      {
        h: "Deposit Policy",
        list: [
          "A 20% reservation deposit is required to hold the vehicle.",
          "The deposit is non-refundable if you do not show up on the rental date.",
          "The deposit is deducted from the total rental price at pickup.",
        ],
      },
      {
        h: "Customer Responsibilities",
        list: [
          "Return the vehicle at the agreed date, time and location with the same fuel level.",
          "Report accidents, damage or breakdowns immediately to our support line.",
          "Fines, traffic violations and toll charges incurred during the rental are the customer's responsibility.",
          "Keep the vehicle secure and locked when unattended.",
        ],
      },
    ],
  },
  rw: {
    title: "Amabwiriza n'amasezerano",
    intro:
      "Aya mabwiriza akurikizwa kuri buri bukode bukorewe kuri Izere Car Rental. Nyamuneka yasome mbere yo kwemeza ubukode bwawe.",
    sections: [
      {
        h: "Amasezerano rusange",
        list: [
          "Ukodesha agomba kuba afite nibura imyaka 21 kandi afite uruhushya rwo gutwara rumaze nibura umwaka umwe.",
          "Indangamuntu cyangwa pasiporo bigomba kwerekanwa igihe ufata imodoka.",
          "Imodoka itwarwa gusa n'abashoferi banditse ku masezerano y'ubukode.",
          "Imodoka ntigomba gukoreshwa mu marushanwa, gukurura, kongera kuyikodesha cyangwa ibikorwa binyuranyije n'amategeko.",
        ],
      },
      {
        h: "Politiki y'ibanga",
        list: [
          "Dufata gusa amakuru akenewe: amazina, numero ya telefone, aho ufatira imodoka, amatariki n'amasaha.",
          "Amakuru yawe ntagurishwa. Ahabwa gusa abafatanyabikorwa bakenewe mu kugeza imodoka.",
          "Ushobora gusaba guhindura cyangwa gusiba amakuru yawe kuri izererental@gmail.com.",
        ],
      },
      {
        h: "Politiki y'ubukode",
        list: [
          "Ubukode bwemezwa iyo ingwate ya 20% yakiriwe.",
          "Ibiciro bibarwa ku munsi w'amasaha 24, guhera ku itariki n'isaha wahisemo.",
          "Ahantu ha premium hongerwaho 25,000 Frw yo kuyigeza, bigaragara mbere yo kwishyura.",
          "Amafaranga asigaye (80%) yishyurwa ufata imodoka.",
        ],
      },
      {
        h: "Politiki yo guhagarika",
        list: [
          "Guhagarika ubukode bisabwa kuri telefone cyangwa imeyili mbere y'itariki n'isaha yo gufata imodoka.",
          "Ingwate ntisubizwa iyo uhagaritse cyangwa utaje.",
          "Guhindura amatariki biterwa n'uko imodoka ihari kandi bisabwa nibura amasaha 24 mbere.",
        ],
      },
      {
        h: "Politiki yo gusubiza amafaranga",
        list: [
          "Iyo Izere Car Rental itabashije gutanga imodoka, ingwate isubizwa yose.",
          "Amafaranga yemewe gusubizwa atangwa mu minsi 7 y'akazi.",
          "Iminsi itakoreshejwe nyuma yo gufata imodoka ntisubizwa.",
        ],
      },
      {
        h: "Politiki y'ingwate",
        list: [
          "Ingwate ya 20% irakenewe kugira ngo imodoka ibikwe.",
          "Iyi ngwate ntisubizwa nutaza ku munsi wemeranyijweho.",
          "Ingwate ikurwa ku giteranyo cy'ubukode igihe ufata imodoka.",
        ],
      },
      {
        h: "Inshingano z'umukiriya",
        list: [
          "Gusubiza imodoka ku itariki, isaha n'ahantu byumvikanyweho, ifite lisansi imwe nk'iyo wahawe.",
          "Kumenyesha ako kanya impanuka, ibyangiritse cyangwa gupfa kw'imodoka.",
          "Amande n'ibihano byo mu muhanda mu gihe cy'ubukode byishyurwa n'umukiriya.",
          "Kubika imodoka ahantu hizewe kandi ikinze igihe utari kumwe na yo.",
        ],
      },
    ],
  },
} as const;

function PoliciesPage() {
  const { lang } = useLanguage();
  const c: {
    title: string;
    intro: string;
    sections: readonly { h: string; list: readonly string[] }[];
  } = CONTENT[lang ?? "en"];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
          <span aria-hidden>/</span>
          <span className="text-foreground font-medium">Policies &amp; Terms</span>
        </nav>
        <PageBackButton />
        <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">{c.title}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{c.intro}</p>

        <div className="mt-10 space-y-8">
          {c.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-display text-xl font-semibold text-foreground">{s.h}</h2>
              <ul className="mt-3 space-y-2">
                {s.list.map((item) => (
                  <li key={item} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Internal links */}
        <div className="mt-12 flex flex-wrap gap-4 border-t border-border/60 pt-8 text-sm">
          <Link to="/" className="text-primary font-semibold underline-offset-2 hover:underline">
            ← Back to home
          </Link>
          <Link to="/about" className="text-muted-foreground underline-offset-2 hover:underline hover:text-foreground">
            About Us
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
