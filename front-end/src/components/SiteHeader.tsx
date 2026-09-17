import { Link } from "@tanstack/react-router";
import izereLogo from "@/assets/izere-logo.png.asset.json";
import { LANGUAGES } from "@/lib/i18n";
import { useLanguage } from "@/lib/language-context";
import { cn } from "@/lib/utils";

export function SiteHeader({
  variant = "solid",
}: {
  variant?: "overlay" | "solid";
}) {
  const { lang, setLang, t } = useLanguage();
  const overlay = variant === "overlay";

  return (
    <header
      className={cn(
        "z-20",
        overlay
          ? "absolute inset-x-0 top-0"
          : "sticky top-0 border-b border-border/70 bg-background/85 backdrop-blur",
      )}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 px-4 py-4 sm:px-6 sm:py-5">

        <Link to="/" className="flex min-w-0 items-center" aria-label={t("brand.name")}>
          <img
            src={izereLogo.url}
            alt={t("brand.name")}
            className={cn(
              "h-30 w-auto object-contain sm:h-34",
              overlay && "drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]",
            )}
          />
        </Link>

        {/* Public nav */}
        <nav className="hidden items-center gap-1 sm:flex" aria-label="Main navigation">
          <Link
            to="/"
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              overlay
                ? "text-ink-foreground/80 hover:text-ink-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {lang === "rw" ? "Ahabanza" : "Home"}
          </Link>
          <Link
            to="/cars-for-sale"
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              overlay
                ? "text-ink-foreground/80 hover:text-ink-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {lang === "rw" ? "Imodoka Zigurishwa" : "Cars for Sale"}
          </Link>
          <Link
            to="/about"
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              overlay
                ? "text-ink-foreground/80 hover:text-ink-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {lang === "rw" ? "Ibyerekeye" : "About"}
          </Link>
        </nav>

        <div
          className={cn(
            "flex shrink-0 gap-1 rounded-full p-1",
            overlay ? "bg-ink-foreground/10 backdrop-blur" : "bg-surface",
          )}
        >
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                lang === l.code
                  ? overlay
                    ? "bg-ink-foreground text-ink"
                    : "bg-primary text-primary-foreground"
                  : overlay
                    ? "text-ink-foreground/80 hover:text-ink-foreground"
                    : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l.code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
