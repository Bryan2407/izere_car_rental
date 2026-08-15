import { CarFront, UserRound } from "lucide-react";
import type { RentalType } from "@/data/cars";
import { cn } from "@/lib/utils";

const LABELS: Record<RentalType, { en: string; rw: string }> = {
  "self-drive": { en: "SELF DRIVE", rw: "UTWARA WENYINE" },
  "with-driver": { en: "WITH DRIVER", rw: "N'UMUSHOFERI" },
};

export function RentalTypeBadge({
  type,
  lang = "en",
  size = "md",
  className,
}: {
  type: RentalType;
  lang?: "en" | "rw";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const selfDrive = type === "self-drive";
  const Icon = selfDrive ? CarFront : UserRound;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full font-extrabold uppercase tracking-wide shadow-card ring-1 ring-inset",
        selfDrive
          ? "bg-primary text-primary-foreground ring-primary/40"
          : "bg-gold text-gold-foreground ring-gold/40",
        size === "sm" && "px-3 py-1 text-[10px]",
        size === "md" && "px-4 py-1.5 text-xs",
        size === "lg" && "px-5 py-2 text-sm",
        className,
      )}
    >
      <Icon className={cn(size === "lg" ? "size-5" : "size-4")} strokeWidth={2.5} />
      {LABELS[type][lang]}
    </span>
  );
}
