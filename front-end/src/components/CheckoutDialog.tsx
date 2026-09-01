/**
 * CheckoutDialog — agora ligado ao backend real.
 *
 * Fluxo:
 * 1. Cliente preenche nome + telefone
 * 2. Escolhe método de pagamento (MTN MoMo / Airtel)
 * 3. Backend cria/encontra o customer, cria o booking e inicia o pedido MoMo
 * 4. Cliente confirma o pagamento no telemóvel
 * 5. Frontend verifica o status do pagamento com o backend (polling)
 * 6. Sucesso → mostra código de reserva
 */

import { useState, useRef } from "react";
import { format, differenceInCalendarDays } from "date-fns";
import { CheckCircle2, Loader2, ShieldAlert, AlertCircle } from "lucide-react";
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
import { customersApi, bookingsApi, paymentsApi } from "@/lib/api";

const MTN_MOMO_LOGO_URL = "https://momoapi.mtn.com/content/momo_mtnb.png";
const AIRTEL_LOGO_URL = "https://upload.wikimedia.org/wikipedia/commons/1/18/Airtel_logo.svg";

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
const MAX_POLLS = 24; // 24 × 5s = 2 min max
const POLL_INTERVAL_MS = 5000;

async function pollPaymentStatus(
  transactionReference: string,
  signal: AbortSignal,
): Promise<"completed" | "failed" | "timeout"> {
  for (let i = 0; i < MAX_POLLS; i++) {
    if (signal.aborted) return "failed";
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    if (signal.aborted) return "failed";

    try {
      const payment = await paymentsApi.verify(transactionReference);
      if (payment.status === "completed") return "completed";
      if (payment.status === "failed") return "failed";
      // "processing" → keep polling
    } catch {
      // Network hiccup — keep trying
    }
  }
  return "timeout";
}

// ── Polling helper ────────────────────────────────────────────────────────────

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
  const [status, setStatus] = useState<"idle" | "paying" | "done" | "error">("idle");
  const [apiError, setApiError] = useState<string | null>(null);
  const [bookingCode, setBookingCode] = useState("");
  const [methodOpen, setMethodOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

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
    setStatus("idle");
    setApiError(null);
    setMethodOpen(false);
    abortRef.current?.abort();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: { name?: string; phone?: string } = {};
    if (`${firstName} ${lastName}`.trim().length < 3) next.name = t("checkout.errName");
    if (!/^[+0-9\s-]{9,15}$/.test(phone.trim())) next.phone = t("checkout.errPhone");
    setErrors(next);
    if (Object.keys(next).length) return;
    setMethodOpen(true);
  }

  async function payWith(method: "mtn" | "airtel") {
    setMethodOpen(false);
    setStatus("paying");
    setApiError(null);

    // These are guaranteed non-null by the early return guard above
    const safeCar = car!;
    const safeFrom = from!;
    const safeTo = to!;

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      // 1. Find or create customer
      let customerId: string;
      try {
        const customerList = await customersApi.list({ search: phone.trim() });
        const existing = (customerList.data ?? []).find(
          (c) => c.phone.replace(/\s/g, "") === phone.replace(/\s/g, ""),
        );
        if (existing) {
          customerId = existing.id;
        } else {
          const newCustomer = await customersApi.create({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: `${phone.replace(/[\s+]/g, "")}@izere.customer`,
            phone: phone.trim(),
          });
          customerId = newCustomer.id;
        }
      } catch {
        throw new Error("Could not register customer. Please try again.");
      }

      // 2. Create booking
      let bookingId: string;
      let code: string;
      try {
        const booking = await bookingsApi.create({
          customerId,
          vehicleId: safeCar.id,
          startDate: safeFrom,
          endDate: safeTo,
          pickupLocation: location?.name ?? "Kigali",
          rentalType: safeCar.rentalType === "with-driver" ? "with_driver" : "self_drive",
          pickupTime: pickupTime,
          returnTime: returnTime,
          notes: undefined,
        });
        bookingId = booking.id;
        code = booking.bookingCode;
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          "Could not create booking. The vehicle may no longer be available.";
        throw new Error(msg);
      }

      // 3. Initiate Mobile Money payment
      let transactionReference: string;
      try {
        const payment = await paymentsApi.initiate({
          bookingId,
          amount: deposit,
          method: method === "mtn" ? "mtn_momo" : "airtel_money",
          phoneNumber: phone.trim(),
        });
        transactionReference = payment.transactionReference;
      } catch {
        throw new Error(
          "Mobile money payment could not be initiated. Please check your number and try again.",
        );
      }

      // 4. Poll for payment confirmation (customer confirms on their phone)
      const result = await pollPaymentStatus(transactionReference, ctrl.signal);

      if (result === "completed") {
        setBookingCode(code);
        setStatus("done");
      } else if (result === "timeout") {
        throw new Error(
          "Payment confirmation timed out. Your booking is saved — please verify the payment with our team.",
        );
      } else {
        throw new Error("Payment was not completed. Please try again.");
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setApiError(
        err instanceof Error ? err.message : "An unexpected error occurred. Please try again.",
      );
      setStatus("error");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-h-[92vh] max-w-lg overflow-hidden rounded-3xl p-0">
        <ScrollArea className="max-h-[92vh]">
          {/* ── Success ── */}
          {status === "done" ? (
            <div className="p-8 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="size-8 text-primary" />
              </div>
              <DialogTitle className="mt-5 text-2xl font-bold">{t("success.title")}</DialogTitle>
              <DialogDescription className="mt-2 text-sm">{t("success.body")}</DialogDescription>
              <div className="mt-5 rounded-2xl bg-surface p-4">
                <span className="text-xs text-muted-foreground">{t("success.ref")}</span>
                <p className="text-lg font-bold tracking-widest">{bookingCode}</p>
              </div>
              <Button
                variant="hero"
                size="lg"
                className="mt-6 w-full"
                onClick={() => {
                  reset();
                  onOpenChange(false);
                }}
              >
                {t("success.close")}
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="p-6">
              <DialogHeader className="text-left">
                <DialogTitle className="text-2xl font-bold">{t("checkout.title")}</DialogTitle>
                <DialogDescription>{t("checkout.subtitle")}</DialogDescription>
              </DialogHeader>

              {/* ── Error banner ── */}
              {status === "error" && apiError && (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{apiError}</span>
                </div>
              )}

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
                type={status === "error" ? "button" : "submit"}
                variant="hero"
                size="lg"
                className="mt-6 w-full"
                disabled={status === "paying"}
                onClick={status === "error" ? () => setStatus("idle") : undefined}
              >
                {status === "paying" ? (
                  <>
                    <Loader2 className="animate-spin" />
                    {t("checkout.paying")}
                  </>
                ) : status === "error" ? (
                  "Try again"
                ) : (
                  `${t("checkout.pay")} · ${formatRWF(deposit)}`
                )}
              </Button>
            </form>
          )}
        </ScrollArea>
      </DialogContent>

      {/* ── Payment method selector ── */}
      <Dialog open={methodOpen} onOpenChange={setMethodOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl font-bold">{t("pay.title")}</DialogTitle>
            <DialogDescription>
              {t("pay.subtitle")} · {formatRWF(deposit)}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void payWith("mtn")}
              className="flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-5 transition-colors hover:border-primary"
            >
              <img
                src={MTN_MOMO_LOGO_URL}
                alt="MTN Mobile Money"
                className="h-14 w-auto max-w-40 object-contain"
              />
              <span className="text-sm font-bold">MTN Mobile Money</span>
            </button>
            <button
              type="button"
              onClick={() => void payWith("airtel")}
              className="flex flex-col items-center gap-3 rounded-2xl border-2 border-border/70 bg-surface p-5 transition-colors hover:border-primary"
            >
              <img
                src={AIRTEL_LOGO_URL}
                alt="Airtel Money"
                className="h-14 w-auto max-w-40 object-contain"
              />
              <span className="text-sm font-bold">Airtel Money</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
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
