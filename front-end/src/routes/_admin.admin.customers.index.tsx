import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, UserRound, UsersRound, Star, Ban, Plus, Loader2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  BookingStatusPill, EmptyState, PageHeading, StatCard, TableSkeleton, formatRWF,
} from "@/components/admin/ui";
import { customersApi, bookingsApi, type ApiCustomer } from "@/lib/api";

export const Route = createFileRoute("/_admin/admin/customers/")({
  head: () => ({ meta: [{ title: "Customers — Izere Car Rental Admin" }, { name: "robots", content: "noindex" }] }),
  component: CustomersPage,
});

function initials(c: ApiCustomer) {
  return `${c.firstName[0] ?? ""}${c.lastName[0] ?? ""}`.toUpperCase();
}

function CustomersPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<ApiCustomer | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["customers", "admin-list", q],
    queryFn: () => customersApi.list({ search: q || undefined, limit: 100 }),
    staleTime: 30_000,
  });

  const customers = data?.data ?? [];

  const filtered = q.trim()
    ? customers.filter((c) =>
        `${c.firstName} ${c.lastName} ${c.email} ${c.phone}`.toLowerCase().includes(q.toLowerCase()))
    : customers;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => customersApi.delete(id),
    onSuccess: () => { toast.success("Customer deleted."); qc.invalidateQueries({ queryKey: ["customers"] }); setSelected(null); },
    onError: () => toast.error("Failed to delete customer."),
  });

  // History for the selected customer
  const { data: historyData } = useQuery({
    queryKey: ["bookings", "customer-history", selected?.id],
    queryFn: () => bookingsApi.customerHistory(selected!.id),
    enabled: !!selected,
  });
  const history = historyData ?? [];

  return (
    <div className="space-y-5">
      <PageHeading
        title="Customers"
        description={`${customers.length} customers`}
        action={
          <Button className="rounded-xl" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Add customer
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total customers" value={customers.length} icon={UsersRound} tone="blue" />
        <StatCard label="Active" value={customers.filter((c) => c.isActive).length} icon={Star} tone="green" />
        <StatCard label="Inactive" value={customers.filter((c) => !c.isActive).length} icon={Ban} tone="red" />
        <StatCard label="Total bookings" value={customers.reduce((s, c) => s + c.totalBookings, 0)} icon={UserRound} tone="gold" />
      </div>

      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/70 p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, phone or email" className="h-10 rounded-xl pl-9" />
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={UsersRound} title="No customers found" description="Adjust your search." />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Bookings</TableHead>
                  <TableHead>Since</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-surface text-xs font-bold">{initials(c)}</AvatarFallback>
                        </Avatar>
                        <span className="whitespace-nowrap font-semibold">{c.firstName} {c.lastName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{c.phone}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{c.email}</TableCell>
                    <TableCell className="text-right">{c.totalBookings}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${c.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                        {c.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(c)}>View</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Customer detail sheet */}
      <Sheet open={selected !== null} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{selected?.firstName} {selected?.lastName}</SheetTitle>
          </SheetHeader>
          {selected && (
            <div className="space-y-5 p-4 pt-0">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Detail label="Phone" value={selected.phone} />
                <Detail label="Email" value={selected.email} />
                <Detail label="Total bookings" value={String(selected.totalBookings)} />
                {selected.address && <Detail label="Address" value={selected.address} />}
                {selected.nationalId && <Detail label="National ID" value={selected.nationalId} />}
                {selected.driverLicense && <Detail label="Driver licence" value={selected.driverLicense} />}
                <Detail label="Member since" value={new Date(selected.createdAt).toLocaleDateString()} />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</p>
                  <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${selected.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                    {selected.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-bold">Rental history</p>
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No reservations for this customer.</p>
                ) : (
                  <ul className="space-y-2">
                    {history.map((b) => {
                      const vName = typeof b.vehicle === "object" && b.vehicle
                        ? `${(b.vehicle as { brand?: string }).brand ?? ""} ${(b.vehicle as { vehicleModel?: string }).vehicleModel ?? ""}`.trim()
                        : "—";
                      return (
                        <li key={b.id} className="rounded-xl border border-border/70 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{b.bookingCode}</span>
                            <BookingStatusPill status={b.status as "confirmed" | "active" | "pending" | "cancelled" | "completed"} />
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {vName} · {new Date(b.startDate).toLocaleDateString()} → {new Date(b.endDate).toLocaleDateString()}
                          </p>
                          <p className="mt-1 text-sm font-semibold">{formatRWF(b.cost.totalCost)}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <Button variant="destructive" size="sm" className="rounded-xl w-full"
                onClick={() => deleteMutation.mutate(selected.id)} disabled={deleteMutation.isPending}>
                {deleteMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                Delete customer permanently
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Create customer dialog */}
      <CreateCustomerDialog open={creating} onOpenChange={setCreating} onCreated={() => qc.invalidateQueries({ queryKey: ["customers"] })} />
    </div>
  );
}

function CreateCustomerDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: () => void }) {
  const [saving, setSaving] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    try {
      await customersApi.create({
        firstName: String(fd.get("firstName")),
        lastName: String(fd.get("lastName")),
        email: String(fd.get("email")),
        phone: String(fd.get("phone")),
        nationalId: String(fd.get("nationalId") || ""),
        address: String(fd.get("address") || ""),
      });
      toast.success("Customer created.");
      onCreated();
      onOpenChange(false);
    } catch { toast.error("Failed to create customer."); }
    finally { setSaving(false); }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add customer</DialogTitle></DialogHeader>
        <form className="grid gap-3" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1"><Label>First name</Label><Input name="firstName" required /></div>
            <div className="space-y-1"><Label>Last name</Label><Input name="lastName" required /></div>
            <div className="space-y-1"><Label>Email</Label><Input name="email" type="email" required /></div>
            <div className="space-y-1"><Label>Phone</Label><Input name="phone" required /></div>
            <div className="space-y-1"><Label>National ID</Label><Input name="nationalId" /></div>
            <div className="space-y-1"><Label>Address</Label><Input name="address" /></div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />} Create</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}
