/**
 * CheckoutDialog
 *
 * Fluxo:
 * 1. Cliente preenche nome + telefone
 * 2. Clica em "Confirm & contact us"
 * 3. Abre modal de contacto com botão Call e botão WhatsApp
 *    – WhatsApp abre com mensagem pré-preenchida com todos os detalhes
 *    – Call abre o discador com o número da empresa
 */

import { useState } from "react";
import { format, differenceInCalendarDays } from "date-fns";
import { MessageCircle, Phone, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { formatRWF, type Car } from "@/data/cars";
import { getLocation } from "@/data/locations";
import { useLanguage } from "@/lib/language-context";

const COMPANY_PHONE = "+250783853493";
const COMPANY_PHONE_DISPLAY = "+250 783 853 493";
const COMPANY_WHATSAPP = "250783853493"; // WhatsApp needs no + prefix

/**
 * Calculates rental days using calendar-day logic.
 * Both the pickup date and return date count as full occupied days.
 *
 * Examples:
 *   23 May → 23 May = 1 day  (same day rental)
 *   23 May → 25 May = 3 days (23, 24, 25)
 */
function calendarRentalDays(from: Date, to: Date): number {
  return Math.max(1, differenceInCalendarDays(to, from) + 1);
}

export const DEPOSIT_RATE = 0.2;

// Builds the WhatsApp pre-filled message with all booking details
function buildWhatsAppMessage({
  firstName,
  lastName,
  phone,
  car,
  from,
  to,
  days,
  location,
  pickupTime,
  returnTime,
  rentalCost,
  deliveryFee,
  grandTotal,
  deposit,
  balance,
}: {
  firstName: string;
  lastName: string;
  phone: string;
  car: Car;
  from: Date;
  to: Date;
  days: number;
  location: ReturnType<typeof getLocation>;
  pickupTime?: string;
  returnTime?: string;
  rentalCost: number;
  deliveryFee: number;
  grandTotal: number;
  deposit: number;
  balance: number;
}): string {
  const lines = [
    `Hello Izere Car Rental 👋`,
    ``,
    `I'd like to book a vehicle. Here are my details:`,
    ``,
    `👤 *Name:* ${firstName} ${lastName}`,
    `📞 *Phone:* ${phone}`,
    ``,
    `🚗 *Vehicle:* ${car.name}`,
    `📍 *Pickup location:* ${location?.name ?? "—"}`,
    `📅 *Rental date:* ${format(from, "dd MMM yyyy")}${pickupTime ? ` at ${pickupTime}` : ""}`,
    `📅 *Return date:* ${format(to, "dd MMM yyyy")}${returnTime ? ` at ${returnTime}` : ""}`,
    `⏱ *Duration:* ${days} day${days > 1 ? "s" : ""}`,
    ``,
    `💰 *Cost breakdown:*`,
    `  • Rental (${days}d × ${formatRWF(car.pricePerDay)}): ${formatRWF(rentalCost)}`,
    ...(deliveryFee > 0 ? [`  • Delivery fee: ${formatRWF(deliveryFee)}`] : []),
    `  • *Grand total: ${formatRWF(grandTotal)}*`,
    `  • Deposit due (20%): ${formatRWF(deposit)}`,
    `  • Balance on pick-up: ${formatRWF(balance)}`,
    ``,
    `Please confirm availability. Thank you! 🙏`,
  ];
  return encodeURIComponent(lines.join("\n"));
}

export function CheckoutDialog({
  car,
  from,
  to,
  locationId,
  pickupTime,
  returnTime,
  open,
  onOpenChange,
}: {
  car: Car | null;
  from: Date | null;
  to: Date | null;
  locationId: string | null;
  pickupTime?: string;
  returnTime?: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useLanguage();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [contactOpen, setContactOpen] = useState(false);

  if (!car || !from || !to) return null;

  const location = getLocation(locationId);
  const days = calendarRentalDays(from, to);
  const rentalCost = car.pricePerDay * days;
  const deliveryFee = location?.fee ?? 0;
  const grandTotal = rentalCost + deliveryFee;
  const deposit = Math.round(grandTotal * DEPOSIT_RATE);
  const balance = grandTotal - deposit;

  function reset() {
    setFirstName("");
    setLastName("");
    setPhone("");
    setErrors({});
    setContactOpen(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: { name?: string; phone?: string } = {};
    if (`${firstName} ${lastName}`.trim().length < 3) next.name = t("checkout.errName");
    if (!/^[+0-9\s-]{9,15}$/.test(phone.trim())) next.phone = t("checkout.errPhone");
    setErrors(next);
    if (Object.keys(next).length) return;
    setContactOpen(true);
  }

  const waMessage = buildWhatsAppMessage({
    firstName,
    lastName,
    phone,
    car,
    from,
    to,
    days,
    location,
    pickupTime,
    returnTime,
    rentalCost,
    deliveryFee,
    grandTotal,
    deposit,
    balance,
  });

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!o) reset();
          onOpenChange(o);
        }}
      >
        <DialogContent className="max-h-[92vh] max-w-lg overflow-hidden rounded-3xl p-0">
          <ScrollArea className="max-h-[92vh]">
            <form onSubmit={submit} className="p-6">
              <DialogHeader className="text-left">
                <DialogTitle className="text-2xl font-bold">{t("checkout.title")}</DialogTitle>
                <DialogDescription>{t("checkout.subtitle")}</DialogDescription>
              </DialogHeader>

              <div className="mt-6 space-y-4">
                {/* First + Last name */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First name</Label>
                    <Input
                      id="firstName"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="e.g. Aline"
                      className="h-12 rounded-2xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last name</Label>
                    <Input
                      id="lastName"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="e.g. Mutoni"
                      className="h-12 rounded-2xl"
                    />
                  </div>
                </div>
                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}

                <div className="space-y-2">
                  <Label htmlFor="phone">{t("checkout.phone")}</Label>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t("checkout.phonePh")}
                    className="h-12 rounded-2xl"
                  />
                  <p className="text-xs text-muted-foreground">{t("checkout.phoneHint")}</p>
                  {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
                </div>
              </div>

              {/* ── Summary ── */}
              <div className="mt-6 rounded-2xl border border-border/70 bg-surface p-5">
                <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                  {t("checkout.summary")}
                </h3>
                <dl className="mt-4 space-y-2 text-sm">
                  <Row label={t("checkout.vehicle")} value={car.name} />
                  <Row
                    label={t("checkout.location")}
                    value={`${location?.name ?? "—"}${location?.tier === "premium" ? " · Premium" : ""}`}
                  />
                  <Row label={t("checkout.pickupDate")} value={format(from, "dd MMM yyyy")} />
                  {pickupTime && <Row label={t("checkout.pickupTime")} value={pickupTime} />}
                  <Row label={t("checkout.returnDate")} value={format(to, "dd MMM yyyy")} />
                  {returnTime && <Row label={t("checkout.returnTime")} value={returnTime} />}
                  <Row
                    label={t("checkout.rentalDays")}
                    value={`${days} ${days === 1 ? t("catalog.day") : t("catalog.days")}`}
                  />
                  <Row label={t("checkout.dailyRate")} value={formatRWF(car.pricePerDay)} />
                  <Row label={t("checkout.rentalCost")} value={formatRWF(rentalCost)} />
                  <Row
                    label={t("checkout.delivery")}
                    value={deliveryFee === 0 ? t("search.free") : formatRWF(deliveryFee)}
                  />
                  <Separator className="my-3" />
                  <Row label={t("checkout.grandTotal")} value={formatRWF(grandTotal)} />
                  <Row label={t("checkout.balance")} value={formatRWF(balance)} muted />
                  <Separator className="my-3" />
                  <div className="flex items-center justify-between gap-3">
                    <dt className="min-w-0 font-bold">{t("checkout.deposit")}</dt>
                    <dd className="shrink-0 text-xl font-extrabold text-primary">
                      {formatRWF(deposit)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-gold/15 p-4">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-gold-foreground" />
                <p className="min-w-0 text-xs leading-relaxed text-gold-foreground">
                  {t("checkout.depositNote")}
                </p>
              </div>

              <Button
                type="submit"
                variant="hero"
                size="lg"
                className="mt-6 w-full"
              >
                {t("checkout.pay")} · {formatRWF(deposit)}
              </Button>
            </form>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ── Contact modal — Call + WhatsApp ── */}
      <Dialog open={contactOpen} onOpenChange={(v) => !v && setContactOpen(false)}>
        <DialogContent className="max-w-sm rounded-3xl border-border/60 p-0 overflow-hidden">
          {/* Header */}
          <div className="bg-ink px-6 py-6 text-center text-ink-foreground">
            <DialogTitle className="text-xl font-bold">
              Contact us to confirm
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-ink-foreground/70">
              Send us your booking details or give us a call
            </DialogDescription>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-2 gap-4 p-6">
            {/* Call card */}
            <a
              href={`tel:${COMPANY_PHONE}`}
              className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-5 text-center transition-all hover:border-primary hover:bg-primary/5 hover:shadow-soft"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 transition-colors group-hover:bg-primary/20">
                <Phone className="size-6 text-primary" />
              </span>
              <span>
                <span className="block text-sm font-bold">Call us</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                  {COMPANY_PHONE_DISPLAY}
                </span>
              </span>
            </a>

            {/* WhatsApp card */}
            <a
              href={`https://wa.me/${COMPANY_WHATSAPP}?text=${waMessage}`}
              target="_blank"
              rel="noreferrer noopener"
              className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-5 text-center transition-all hover:border-[#25D366] hover:bg-[#25D366]/5 hover:shadow-soft"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#25D366]/10 transition-colors group-hover:bg-[#25D366]/20">
                <MessageCircle className="size-6 text-[#25D366]" />
              </span>
              <span>
                <span className="block text-sm font-bold">WhatsApp</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                  Send booking
                </span>
              </span>
            </a>
          </div>

          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="w-full rounded-2xl border border-border/70 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface"
            >
              Close
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="min-w-0 text-muted-foreground">{label}</dt>
      <dd className={`shrink-0 text-right font-semibold ${muted ? "text-muted-foreground" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
