import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeading } from "@/components/admin/ui";
import { PICKUP_LOCATIONS } from "@/data/locations";
import { settingsApi, type ApiSettings } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: settingsApi.get,
    staleTime: 5 * 60_000,
  });

  const saveMutation = useMutation({
    mutationFn: (data: Partial<Omit<ApiSettings, "id">>) => settingsApi.update(data),
    onSuccess: () => {
      toast.success("Settings saved.");
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: () => toast.error("Failed to save settings."),
  });

  // Local draft state — synced from API on load
  const [draft, setDraft] = useState<Omit<ApiSettings, "id">>({
    depositPercentage: 20,
    premiumDeliveryFee: 25000,
    companyName: "Izere Car Rental",
    companyPhone: "+250 788 123 456",
    companyEmail: "hello@izerecarrental.rw",
    companyAddress: "KG 7 Ave, Kigali, Rwanda",
    notifications: { booking: true, payment: true, cancellation: true, whatsapp: false },
  });

  useEffect(() => {
    if (settings) {
      setDraft({
        depositPercentage: settings.depositPercentage,
        premiumDeliveryFee: settings.premiumDeliveryFee,
        companyName: settings.companyName,
        companyPhone: settings.companyPhone,
        companyEmail: settings.companyEmail,
        companyAddress: settings.companyAddress,
        notifications: settings.notifications,
      });
    }
  }, [settings]);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-48 rounded-xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Settings"
        description="Company profile, pricing rules and notifications."
        action={
          <Button
            className="rounded-xl"
            onClick={() => saveMutation.mutate(draft)}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending
              ? <Loader2 className="size-4 animate-spin" />
              : <Save className="size-4" />}
            Save changes
          </Button>
        }
      />

      <Tabs defaultValue="company">
        <TabsList className="rounded-xl">
          <TabsTrigger value="company">Company</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="locations">Locations</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
        </TabsList>

        {/* ── Company ── */}
        <TabsContent value="company" className="mt-5">
          <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
            <p className="text-sm font-bold">Company profile</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                id="company-name" label="Company name"
                value={draft.companyName}
                onChange={(v) => setDraft({ ...draft, companyName: v })}
              />
              <Field
                id="company-phone" label="Phone"
                value={draft.companyPhone}
                onChange={(v) => setDraft({ ...draft, companyPhone: v })}
              />
              <Field
                id="company-email" label="Email" type="email"
                value={draft.companyEmail}
                onChange={(v) => setDraft({ ...draft, companyEmail: v })}
              />
              <Field
                id="company-address" label="Office address"
                value={draft.companyAddress}
                onChange={(v) => setDraft({ ...draft, companyAddress: v })}
              />
            </div>
          </Card>
        </TabsContent>

        {/* ── Pricing ── */}
        <TabsContent value="pricing" className="mt-5">
          <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
            <p className="text-sm font-bold">Pricing rules</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="deposit">Reservation deposit (%)</Label>
                <Input
                  id="deposit" type="number" min={1} max={100}
                  value={draft.depositPercentage}
                  onChange={(e) => setDraft({ ...draft, depositPercentage: Number(e.target.value) })}
                />
                <p className="text-xs text-muted-foreground">Non-refundable deposit charged at booking time.</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="premium-fee">Premium delivery fee (RWF)</Label>
                <Input
                  id="premium-fee" type="number" min={0}
                  value={draft.premiumDeliveryFee}
                  onChange={(e) => setDraft({ ...draft, premiumDeliveryFee: Number(e.target.value) })}
                />
                <p className="text-xs text-muted-foreground">Applied to premium pickup locations.</p>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* ── Locations ── */}
        <TabsContent value="locations" className="mt-5">
          <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
            <p className="text-sm font-bold">Delivery locations</p>
            <p className="text-xs text-muted-foreground">Standard = free · Premium = adds delivery fee.</p>
            <ul className="mt-4 divide-y divide-border/60">
              {PICKUP_LOCATIONS.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">{l.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">{l.tier} delivery</p>
                  </div>
                  <span className="text-sm font-semibold">
                    {l.tier === "premium"
                      ? `+${draft.premiumDeliveryFee.toLocaleString("en-US")} RWF`
                      : "Free"}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </TabsContent>

        {/* ── Notifications ── */}
        <TabsContent value="notifications" className="mt-5">
          <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
            <p className="text-sm font-bold">Notifications</p>
            <div className="mt-2 divide-y divide-border/60">
              <Toggle
                label="New booking alerts"
                description="Notify the team whenever a reservation is created."
                checked={draft.notifications.booking}
                onChange={(v) => setDraft({ ...draft, notifications: { ...draft.notifications, booking: v } })}
              />
              <Toggle
                label="Payment received"
                description="Alert when a deposit or balance payment is confirmed."
                checked={draft.notifications.payment}
                onChange={(v) => setDraft({ ...draft, notifications: { ...draft.notifications, payment: v } })}
              />
              <Toggle
                label="Cancellations"
                description="Alert when a customer cancels a reservation."
                checked={draft.notifications.cancellation}
                onChange={(v) => setDraft({ ...draft, notifications: { ...draft.notifications, cancellation: v } })}
              />
              <Toggle
                label="WhatsApp notifications"
                description="Requires the WhatsApp Business API to be configured."
                checked={draft.notifications.whatsapp}
                onChange={(v) => setDraft({ ...draft, notifications: { ...draft.notifications, whatsapp: v } })}
              />
            </div>
          </Card>
        </TabsContent>

        {/* ── Integrations (read-only info) ── */}
        <TabsContent value="integrations" className="mt-5">
          <Card className="gap-0 rounded-2xl border-border/70 p-5 shadow-card">
            <p className="text-sm font-bold">Integrations</p>
            <p className="text-xs text-muted-foreground mt-1">
              API keys and credentials are configured in the server <code>.env</code> file for security.
            </p>
            <Separator className="my-4" />
            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <InfoField label="MTN MoMo environment" value={import.meta.env.VITE_API_URL ? "Configured in .env" : "Not configured"} />
              <InfoField label="Airtel Money" value="Configured in .env" />
              <InfoField label="Cloudinary" value="Connected ✅" />
              <InfoField label="MongoDB Atlas" value="Connected ✅" />
            </dl>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function Field({
  id, label, value, onChange, type = "text",
}: {
  id: string; label: string; value: string;
  onChange: (v: string) => void; type?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Toggle({
  label, description, checked, onChange,
}: {
  label: string; description: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );
}
