/**
 * CategoryModal
 * Shown after language selection. The customer picks the type of vehicle
 * they are looking for. Categories are loaded dynamically from the backend.
 * The admin can add/remove categories without any frontend changes.
 *
 * Layout rules:
 *   - Max 6 cards per row on desktop
 *   - Wraps to new rows if more than 6 categories exist
 *   - Scrollable vertically if many categories
 *   - Fully responsive: 2 cols on mobile, 3 on tablet, up to 6 on desktop
 */

import { useQuery } from "@tanstack/react-query";
import { Car, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { vehicleCategoriesApi, type ApiVehicleCategory } from "@/lib/api";
import { useLanguage } from "@/lib/language-context";

type Props = {
  open: boolean;
  onSelect: (category: ApiVehicleCategory | null) => void; // null = "show all"
};

export function CategoryModal({ open, onSelect }: Props) {
  const { lang } = useLanguage();
  const isRw = lang === "rw";

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["vehicle-categories"],
    queryFn: vehicleCategoriesApi.list,
    staleTime: 5 * 60 * 1000,
    enabled: open,
  });

  return (
    <Dialog open={open}>
      <DialogContent
        className="max-w-3xl rounded-3xl border-border/60 p-0 overflow-hidden [&>button]:hidden"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* Header */}
        <div className="bg-ink px-6 py-8 text-center text-ink-foreground">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-gold/20">
            <Car className="size-6 text-gold" />
          </div>
          <DialogTitle className="text-2xl font-bold">
            {isRw ? "Hitamo ubwoko bw'imodoka" : "What type of vehicle do you need?"}
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm text-ink-foreground/70">
            {isRw
              ? "Hitamo ubwoko ukunda kugira ngo tubashe kukwereka imodoka zihuye"
              : "Select a category to see matching vehicles, or browse all"}
          </DialogDescription>
        </div>

        {/* Body */}
        <div className="max-h-[60vh] overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="size-6 animate-spin" />
            </div>
          ) : (
            <>
              {/* Category grid — max 6 per row */}
              {categories.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onSelect(cat)}
                      className="flex flex-col items-center gap-2 rounded-2xl border border-border/70 bg-surface p-4 text-center transition-all hover:border-primary hover:bg-secondary hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
                        <Car className="size-5 text-primary" />
                      </span>
                      <span className="text-xs font-semibold leading-tight">{cat.name}</span>
                      {cat.description && (
                        <span className="text-[10px] text-muted-foreground leading-tight line-clamp-2">
                          {cat.description}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* "Show all" button */}
              <Button
                variant="soft"
                size="lg"
                className="mt-4 w-full"
                onClick={() => onSelect(null)}
              >
                {isRw ? "Erekana imodoka zose" : "Browse all vehicles"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
