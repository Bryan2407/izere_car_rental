import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LANGUAGES, type Lang } from "@/lib/i18n";
import { Globe } from "lucide-react";
import { useState } from "react";

export function LanguageModal({ open, onSelect }: { open: boolean; onSelect: (l: Lang) => void }) {
  const [choice, setChoice] = useState<Lang>("rw");

  return (
    <Dialog open={open}>
      <DialogContent
        className="max-w-md rounded-3xl border-border/60 p-0 overflow-hidden [&>button]:hidden"

        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <div className="bg-ink px-6 py-8 text-center text-ink-foreground">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-gold/20">
            <Globe className="size-6 text-gold" />
          </div>
          <DialogTitle className="text-2xl font-bold">Izere Car Rental</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-ink-foreground/70">
            Hitamo ururimi · Choose your language
          </DialogDescription>
        </div>

        <div className="space-y-3 p-6">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setChoice(l.code)}
              aria-pressed={choice === l.code}
              className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                choice === l.code
                  ? "border-primary bg-secondary shadow-soft"
                  : "border-border hover:bg-muted"
              }`}
            >
              <span className="text-2xl" aria-hidden>
                {l.flag}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{l.native}</span>
                <span className="block text-xs text-muted-foreground">{l.label}</span>
              </span>
              <span
                className={`size-4 shrink-0 rounded-full border-2 ${
                  choice === l.code ? "border-primary bg-primary" : "border-border"
                }`}
              />
            </button>
          ))}

          <Button variant="hero" size="lg" className="w-full" onClick={() => onSelect(choice)}>
            {choice === "rw" ? "Komeza" : "Continue"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
