import { Link } from "@tanstack/react-router";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

const COMPANY_PHONE = "+250 783853498";
const COMPANY_EMAIL = "izererental@gmail.com";
const INSTAGRAM_URL = "https://www.instagram.com/izere_car_rental_rwanda/";

export function SiteFooter() {
  const { t, lang } = useLanguage();

  return (
    <footer className="mt-auto border-t border-border bg-ink text-ink-foreground">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0">
            <h4 className="text-xs font-bold uppercase tracking-wide text-ink-foreground/60">
              {t("footer.social")}
            </h4>
            <div className="mt-4">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Instagram"
                className="grid size-10 place-items-center rounded-full bg-ink-foreground/10 text-ink-foreground transition-colors hover:bg-gold hover:text-gold-foreground"
              >
                <Instagram className="size-5" />
              </a>
            </div>
          </div>

          <nav className="min-w-0">
            <h4 className="text-xs font-bold uppercase tracking-wide text-ink-foreground/60">
              {t("footer.company")}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-ink-foreground/80 transition-colors hover:text-gold">
                  {t("brand.name")}
                </Link>
              </li>
              <li>
                <Link to="/cars-for-sale" className="text-ink-foreground/80 transition-colors hover:text-gold">
                  {lang === "rw" ? "Imodoka Zigurishwa" : "Cars for Sale"}
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-ink-foreground/80 transition-colors hover:text-gold">
                  {t("footer.about")}
                </Link>
              </li>
              <li>
                <Link to="/policies" className="text-ink-foreground/80 transition-colors hover:text-gold">
                  {t("footer.legal")}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="min-w-0">
            <h4 className="text-xs font-bold uppercase tracking-wide text-ink-foreground/60">
              {t("footer.contactTitle")}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-ink-foreground/80">
              <li className="flex min-w-0 items-start gap-2">
                <Phone className="mt-0.5 size-4 shrink-0 text-gold" />
                <a href={`tel:${COMPANY_PHONE.replace(/\s/g, "")}`} className="truncate hover:text-gold">
                  {COMPANY_PHONE}
                </a>
              </li>
              <li className="flex min-w-0 items-start gap-2">
                <Mail className="mt-0.5 size-4 shrink-0 text-gold" />
                <a href={`mailto:${COMPANY_EMAIL}`} className="truncate hover:text-gold">
                  {COMPANY_EMAIL}
                </a>
              </li>
              <li className="flex min-w-0 items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold" />
                <span className="min-w-0">{t("footer.address")}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-ink-foreground/15 pt-6 text-xs text-ink-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0">
            © {new Date().getFullYear()} {t("brand.name")}. {t("footer.rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}
