import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BanknoteX, CreditCard, Download, Plus, Search, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  EmptyState, PageHeading, PaymentStatusPill, StatCard,
  TableSkeleton, formatRWF,
} from "@/components/admin/ui";
import { paymentsApi, type ApiPayment } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PaymentsPage,
});

type PaymentStatus = "pending" | "processing" | "completed" | "failed" | "refunded";

function bookingCode(p: ApiPayment): string {
  if (typeof p.booking === "object" && p.booking !== null) {
    return (p.booking as { bookingCode?: string }).bookingCode ?? "—";
  }
  return "—";
}
function customerName(p: ApiPayment): string {
  if (typeof p.customer === "object" && p.customer !== null) {
    const c = p.customer as { firstName?: string; lastName?: string };
    return `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim() || "—";
  }
  return "—";
}

function PaymentsPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<PaymentStatus | "all">("all");

  const { data, isLoading } = useQuery({
    queryKey: ["payments", "admin-list", { status }],
    queryFn: () =>
      paymentsApi.list({ status: status === "all" ? undefined : status, limit: 100 }),
  });

  const payments = data?.data ?? [];

  const rows = q.trim()
    ? payments.filter(
        (p) =>
          bookingCode(p).toLowerCase().includes(q.toLowerCase()) ||
          customerName(p).toLowerCase().includes(q.toLowerCase()),
      )
    : payments;

  // Stats
  const collected = payments
    .filter((p) => p.status === "completed")
    .reduce((s, p) => s + p.amount, 0);
  const outstanding = payments
    .filter((p) => p.status === "pending" || p.status === "processing")
    .reduce((s, p) => s + p.amount, 0);
  const failed = payments.filter((p) => p.status === "failed").length;

  return (
    <div className="space-y-5">
      <PageHeading
        title="Payments"
        description="Deposits, balances and payment records."
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => toast.info("Payment export will be available soon.")}
            >
              <Download className="size-4" /> Export
            </Button>
            <VerifyPaymentDialog onVerified={() => void 0} />
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Collected" value={formatRWF(collected)} icon={Wallet} tone="green" />
        <StatCard label="Outstanding" value={formatRWF(outstanding)} icon={CreditCard} tone="amber" />
        <StatCard label="Failed" value={failed} icon={BanknoteX} tone="red" />
        <StatCard label="Total transactions" value={payments.length} icon={CreditCard} tone="blue" />
      </div>

      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/70 p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search booking code or customer"
              className="h-10 rounded-xl pl-9"
            />
          </div>
          <Select value={status} onValueChange={(v) => setStatus(v as PaymentStatus | "all")}>
            <SelectTrigger className="h-10 w-44 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["all", "pending", "processing", "completed", "failed", "refunded"] as const).map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s === "all" ? "All statuses" : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : rows.length === 0 ? (
          <EmptyState icon={BanknoteX} title="No payments found" description="Adjust the search or status filter." />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-semibold">
                      <Link
                        to="/admin/bookings/$code"
                        params={{ code: bookingCode(p) }}
                        className="hover:text-primary hover:underline"
                      >
                        {bookingCode(p)}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{customerName(p)}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{p.phoneNumber}</TableCell>
                    <TableCell className="whitespace-nowrap capitalize">
                      {p.method.replace("_", " ")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">
                      {formatRWF(p.amount)}
                    </TableCell>
                    <TableCell>
                      <PaymentStatusPill status={p.status as "paid" | "partial" | "unpaid" | "refunded"} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}

function VerifyPaymentDialog({ onVerified }: { onVerified: () => void }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [ref, setRef] = useState("");

  const verifyMutation = useMutation({
    mutationFn: () => paymentsApi.verify(ref.trim()),
    onSuccess: (payment) => {
      toast.success(`Payment ${payment.status} — ${payment.transactionReference}`);
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["bookings"] });
      onVerified();
      setOpen(false);
      setRef("");
    },
    onError: () => toast.error("Could not verify payment. Check the reference and try again."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-xl">
          <Plus className="size-4" /> Verify payment
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verify a payment</DialogTitle>
          <DialogDescription>
            Enter the transaction reference to re-check its status directly with MTN / Airtel.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="pay-ref">Transaction reference</Label>
            <Input
              id="pay-ref"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="e.g. 550e8400-e29b-41d4-..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            onClick={() => verifyMutation.mutate()}
            disabled={!ref.trim() || verifyMutation.isPending}
          >
            {verifyMutation.isPending ? "Verifying…" : "Verify"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
