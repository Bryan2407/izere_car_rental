/**
 * IntentModal
 *
 * Shown after language selection on first visit of the session.
 *
 * Step 1 — Intent: "Rent a Car" or "Buy a Car"
 * Step 2 (Rent only) — Category: pick a rental category or browse all
 *
 * Choosing "Buy a Car" navigates directly to /cars-for-sale.
 * Choosing "Rent a Car" either goes straight to the home search (browse all)
 * or saves a category filter that is applied on the /cars page.
 */

import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Car, KeyRound, Loader2, ShoppingBag } from "lucide-react";

import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { vehicleCategoriesApi, type ApiVehicleCategory } from "@/lib/api";
import { useLanguage } from "@/lib/language-context";

const CATEGORY_KEY = "izere.category";
const INTENT_KEY = "izere.intent"; // "rent" | "buy"

type Intent = "rent" | "buy";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function IntentModal({ open, onClose }: Props) {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const isRw = lang === "rw";

  // "intent" = first step, "category" = second step (rent only)
  const [step, setStep] = useState<"intent" | "category">("intent");

  // Pre-fetch rental categories so step 2 is instant
  const { data: categories = [], isLoading: loadingCats } = useQuery({
    queryKey: ["vehicle-categories"],
    queryFn: vehicleCategoriesApi.list,
    staleTime: 5 * 60 * 1000,
    enabled: open,
  });

  function saveAndClose(intent: Intent, category: ApiVehicleCategory | null) {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(INTENT_KEY, intent);
      sessionStorage.setItem(CATEGORY_KEY, category ? category.name : "all");
    }
    onClose();
  }

  function handleIntentSelect(intent: Intent) {
    if (intent === "buy") {
      saveAndClose("buy", null);
      void navigate({ to: "/cars-for-sale" as "/" });
      return;
    }
    // Rent — go to step 2
    setStep("category");
  }

  function handleCategorySelect(cat: ApiVehicleCategory | null) {
    saveAndClose("rent", cat);
    // Stay on home page — the BookingSearch is already there
  }

  function handleBack() {
    setStep("intent");
  }

  return (
    <Dialog open={open}>
      <DialogContent
        className="max-w-lg rounded-3xl border-border/60 p-0 overflow-hidden [&>button]:hidden"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* ── Header ──────────────────────────────────────────── */}
        <div className="bg-ink px-6 py-8 text-center text-ink-foreground">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-gold/20">
            <Car className="size-6 text-gold" />
          </div>
          <DialogTitle className="text-2xl font-bold">
            {step === "intent"
              ? isRw ? "Urashaka iki?" : "What are you looking for?"
              : isRw ? "Hitamo ubwoko bw'imodoka" : "What type of vehicle?"}
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm text-ink-foreground/70">
            {step === "intent"
              ? isRw
                ? "Hitamo uburyo bw'imodoka ukeneye"
                : "Choose what you'd like to do today"
              : isRw
                ? "Hitamo ubwoko ukunda kugira ngo tubashe kukwereka imodoka zihuye"
                : "Pick a category or browse the full fleet"}
          </DialogDescription>
        </div>

        {/* ── Body ────────────────────────────────────────────── */}
        <div className="p-6">

          {/* ── Step 1: Intent ── */}
          {step === "intent" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {/* Rent */}
              <button
                type="button"
                onClick={() => handleIntentSelect("rent")}
                className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-6 text-center transition-all hover:border-primary hover:bg-secondary hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <KeyRound className="size-7 text-primary" />
                </span>
                <span>
                  <span className="block text-base font-bold">
                    {isRw ? "Kodesha Imodoka" : "Rent a Car"}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {isRw
                      ? "Kodesha iminsi ukeneye, wishyure 20% gusa"
                      : "Self-drive or with chauffeur. 20% deposit only."}
                  </span>
                </span>
              </button>

              {/* Buy */}
              <button
                type="button"
                onClick={() => handleIntentSelect("buy")}
                className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-6 text-center transition-all hover:border-primary hover:bg-secondary hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <ShoppingBag className="size-7 text-primary" />
                </span>
                <span>
                  <span className="block text-base font-bold">
                    {isRw ? "Gura Imodoka" : "Buy a Car"}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {isRw
                      ? "Reba imodoka zigurishwa muri u Rwanda"
                      : "Browse vehicles available for purchase in Rwanda"}
                  </span>
                </span>
              </button>
            </div>
          )}

          {/* ── Step 2: Rental category ── */}
          {step === "category" && (
            <>
              {loadingCats ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                  <Loader2 className="size-6 animate-spin" />
                </div>
              ) : (
                <>
                  {categories.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleCategorySelect(cat)}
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

                  <Button
                    variant="soft"
                    size="lg"
                    className="mt-4 w-full"
                    onClick={() => handleCategorySelect(null)}
                  >
                    {isRw ? "Erekana imodoka zose" : "Browse all rental vehicles"}
                  </Button>
                </>
              )}

              <button
                type="button"
                onClick={handleBack}
                className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                ← {isRw ? "Subira inyuma" : "Back"}
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
