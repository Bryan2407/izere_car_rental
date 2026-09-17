import { CarFront, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export type RentalTypeFull = "self-drive" | "with-driver" | "both";

const LABELS: Record<RentalTypeFull, { en: string; rw: string }> = {
  "self-drive":  { en: "SELF DRIVE",  rw: "UTWARA WENYINE" },
  "with-driver": { en: "WITH DRIVER", rw: "N'UMUSHOFERI" },
  "both":        { en: "SELF DRIVE",  rw: "UTWARA WENYINE" }, // used only in single-badge fallback
};

const DRIVER_LABELS: Record<string, { en: string; rw: string }> = {
  "both": { en: "WITH DRIVER", rw: "N'UMUSHOFERI" },
};

/**
 * Renders one badge for self-drive / with-driver,
 * or two badges side by side when rentalType === "both".
 */
export function RentalTypeBadge({
  type,
  lang = "en",
  size = "md",
  className,
}: {
  type: RentalTypeFull;
  lang?: "en" | "rw";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "sm" ? "px-3 py-1 text-[10px]" :
    size === "lg" ? "px-5 py-2 text-sm" :
                   "px-4 py-1.5 text-xs";

  const base = cn(
    "inline-flex items-center gap-2 rounded-full font-extrabold uppercase tracking-wide shadow-card ring-1 ring-inset",
    sizeClass,
  );

  if (type === "both") {
    return (
      <span className={cn("flex flex-wrap gap-1.5", className)}>
        {/* Self-drive badge */}
        <span className={cn(base, "bg-primary text-primary-foreground ring-primary/40")}>
          <CarFront className={cn(size === "lg" ? "size-5" : "size-4")} strokeWidth={2.5} />
          {LABELS["self-drive"][lang]}
        </span>
        {/* With-driver badge */}
        <span className={cn(base, "bg-gold text-gold-foreground ring-gold/40")}>
          <UserRound className={cn(size === "lg" ? "size-5" : "size-4")} strokeWidth={2.5} />
          {DRIVER_LABELS["both"][lang]}
        </span>
      </span>
    );
  }

  const selfDrive = type === "self-drive";
  const Icon = selfDrive ? CarFront : UserRound;

  return (
    <span
      className={cn(
        base,
        selfDrive
          ? "bg-primary text-primary-foreground ring-primary/40"
          : "bg-gold text-gold-foreground ring-gold/40",
        className,
      )}
    >
      <Icon className={cn(size === "lg" ? "size-5" : "size-4")} strokeWidth={2.5} />
      {LABELS[type][lang]}
    </span>
  );
}
