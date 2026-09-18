import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { LanguageProvider, useLanguage } from "../lib/language-context";
import { AuthProvider } from "../lib/auth-context";
import { LanguageModal } from "../components/LanguageModal";
import { IntentModal } from "../components/IntentModal";
import { Toaster } from "../components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";

const SITE_URL = "https://izerecarrental.com";
const OG_IMAGE = `${SITE_URL}/og-image.svg`;

// Local Business JSON-LD schema
const LOCAL_BUSINESS_SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": `${SITE_URL}/#business`,
  name: "Izere Car Rental",
  description:
    "Izere Car Rental provides clean, verified vehicles for self-drive and chauffeur rentals across Rwanda, with delivery to your preferred pickup location.",
  url: SITE_URL,
  logo: `${SITE_URL}/izere-logo.png`,
  image: OG_IMAGE,
  telephone: "+250783853498",
  email: "izererental@gmail.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "KG 7 Ave",
    addressLocality: "Kigali",
    addressCountry: "RW",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: -1.9441,
    longitude: 30.0619,
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "07:00",
      closes: "20:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Sunday"],
      opens: "08:00",
      closes: "18:00",
    },
  ],
  sameAs: ["https://www.instagram.com/izere_car_rental_rwanda/"],
  currenciesAccepted: "RWF",
  priceRange: "$$",
  areaServed: {
    "@type": "Country",
    name: "Rwanda",
  },
});

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <nav className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
          <Link
            to="/cars-for-sale"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Browse cars for sale
          </Link>
        </nav>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Izere Car Rental — Car Rental in Rwanda" },
      {
        name: "description",
        content:
          "Rent clean, verified cars across Rwanda with only a 20% reservation deposit. Self-drive and chauffeur rentals delivered to you in Kigali and beyond.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Izere Car Rental" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Izere Car Rental — Car Rental in Rwanda" },
      { property: "og:locale", content: "en_US" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
      { name: "twitter:site", content: "@izere_car_rental_rwanda" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&family=Manrope:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "canonical", href: SITE_URL },
    ],
    // JSON-LD via the head() API so TanStack Start includes it in the SSR shell
    // correctly — avoids dangerouslySetInnerHTML in RootShell which causes #418
    scripts: [
      {
        type: "application/ld+json",
        children: LOCAL_BUSINESS_SCHEMA,
      },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function LanguageGate() {
  const { lang, setLang } = useLanguage();
  const [intentOpen, setIntentOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Never show the language/intent modals on admin routes
  const isAdminRoute = pathname.startsWith("/admin");

  const INTENT_KEY = "izere.intent";

  function handleLanguageSelect(l: Parameters<typeof setLang>[0]) {
    setLang(l);
    // Show intent modal only on first visit of this session
    const stored =
      typeof sessionStorage !== "undefined" ? sessionStorage.getItem(INTENT_KEY) : null;
    if (stored === null) {
      setIntentOpen(true);
    }
  }

  if (isAdminRoute) return null;

  return (
    <>
      <LanguageModal open={lang === null} onSelect={handleLanguageSelect} />
      <IntentModal open={intentOpen} onClose={() => setIntentOpen(false)} />
    </>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <LanguageGate />
          <Outlet />
          <Toaster closeButton position="top-right" />
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
