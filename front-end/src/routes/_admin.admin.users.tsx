import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Eye, EyeOff, KeyRound, Loader2, Plus, Trash2, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PageHeading, Pill } from "@/components/admin/ui";
import { usersApi, authApi, api, type ApiUser } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { rolePermissions } from "@/data/admin";

export const Route = createFileRoute("/_admin/admin/users")({
  head: () => ({
    meta: [
      { title: "Users & roles — Izere Car Rental Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UsersPage,
});

// Backend role values → display labels
const ROLE_VALUES = ["super_admin", "manager", "staff"] as const;
type RoleValue = (typeof ROLE_VALUES)[number];

const ROLE_LABEL: Record<RoleValue, string> = {
  super_admin: "Super Admin",
  manager: "Manager",
  staff: "Staff",
};

const ROLE_TONE: Record<RoleValue, "gold" | "blue" | "slate"> = {
  super_admin: "gold",
  manager: "blue",
  staff: "slate",
};

// Map backend role to display tone / label
function roleLabel(role: string): string {
  return ROLE_LABEL[role as RoleValue] ?? role;
}
function roleTone(role: string): "gold" | "blue" | "slate" {
  return ROLE_TONE[role as RoleValue] ?? "slate";
}

function UsersPage() {
  const qc = useQueryClient();
  const { user: currentUser } = useAuth();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users", "admin-list"],
    queryFn: () => usersApi.list(),
    staleTime: 60_000,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      usersApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast.success("User updated.");
    },
    onError: () => toast.error("Failed to update user."),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => usersApi.deactivate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast.success("User deleted permanently.");
    },
    onError: () => toast.error("Failed to delete user."),
  });

  return (
    <div className="space-y-5">
      <PageHeading
        title="Users & roles"
        description={`${users.length} admin accounts`}
        action={<InviteDialog onCreated={() => qc.invalidateQueries({ queryKey: ["users"] })} />}
      />

      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Last login</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-surface text-xs font-bold">
                            {`${u.firstName[0] ?? ""}${u.lastName[0] ?? ""}`.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="whitespace-nowrap font-semibold">
                          {u.firstName} {u.lastName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <Select
                        value={u.role}
                        onValueChange={(v) => updateMutation.mutate({ id: u.id, data: { role: v } })}
                      >
                        <SelectTrigger className="h-9 w-40 rounded-xl">
                          <SelectValue>
                            <Pill tone={roleTone(u.role)}>{roleLabel(u.role)}</Pill>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {ROLE_VALUES.map((r) => (
                            <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {u.lastLogin
                        ? new Date(u.lastLogin).toLocaleString()
                        : "Never"}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={u.isActive}
                        aria-label={`Toggle ${u.firstName}`}
                        onCheckedChange={(c) =>
                          updateMutation.mutate({ id: u.id, data: { isActive: c } })
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Change password — only visible on your own row */}
                        {currentUser?.id === u.id && (
                          <ChangePasswordDialog />
                        )}
                        <Button
                          variant="ghost" size="icon"
                          aria-label={`Deactivate ${u.firstName}`}
                          disabled={deactivateMutation.isPending}
                          onClick={() => deactivateMutation.mutate(u.id)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Static permissions matrix — roles don't change often */}
      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 p-0 shadow-card">
        <div className="border-b border-border/70 p-4">
          <p className="text-sm font-bold">Permissions by role</p>
          <p className="text-xs text-muted-foreground">What each role can do inside the admin panel.</p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Permission</TableHead>
                {(["Super Admin", "Manager", "Staff"] as const).map((r) => (
                  <TableHead key={r} className="text-center">
                    <Pill tone={r === "Super Admin" ? "gold" : r === "Manager" ? "blue" : "slate"}>{r}</Pill>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rolePermissions.map((p) => (
                <TableRow key={p.permission}>
                  <TableCell className="font-semibold">{p.permission}</TableCell>
                  {(["Super Admin", "Manager", "Staff"] as const).map((r) => (
                    <TableCell key={r} className="text-center">
                      {p.roles[r]
                        ? <Check className="mx-auto size-4 text-emerald-600" />
                        : <X className="mx-auto size-4 text-muted-foreground" />}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}

// ── Change password dialog (self-service only) ───────────────────────────────

function ChangePasswordDialog() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Check eligibility when dialog opens
  const { data: status } = useQuery({
    queryKey: ["password-change-status"],
    queryFn: authApi.passwordChangeStatus,
    enabled: open,
    staleTime: 0,
  });

  function reset() {
    setFormError(null);
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    const currentPassword = String(fd.get("currentPassword"));
    const newPassword = String(fd.get("newPassword"));
    const confirmPassword = String(fd.get("confirmPassword"));

    if (newPassword !== confirmPassword) {
      setFormError("New passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword, confirmPassword });
      toast.success("Password changed successfully. Please log in again.");
      setOpen(false);
      reset();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Failed to change password.";
      setFormError(msg);
    } finally {
      setSaving(false);
    }
  }

  const canChange = status?.canChange ?? true; // optimistic while loading
  const daysLeft = status?.daysUntilEligible ?? 0;

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change my password">
          <KeyRound className="size-4 text-muted-foreground" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            Change your password
          </DialogTitle>
        </DialogHeader>

        {/* Cooldown notice */}
        {status && !canChange && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/40 dark:bg-amber-900/20 dark:text-amber-300">
            You can change your password again in <strong>{daysLeft} day{daysLeft === 1 ? "" : "s"}</strong>.
            Passwords can only be changed once every 7 days.
          </div>
        )}

        {/* Error banner */}
        {formError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </div>
        )}

        <form className="grid gap-4" onSubmit={handleSubmit}>
          {/* Current password */}
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">Current password</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                name="currentPassword"
                type={showCurrent ? "text" : "password"}
                required
                className="pr-10"
                disabled={!canChange}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* New password */}
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <div className="relative">
              <Input
                id="newPassword"
                name="newPassword"
                type={showNew ? "text" : "password"}
                required
                minLength={8}
                placeholder="Min 8 chars, uppercase, number, special"
                className="pr-10"
                disabled={!canChange}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* Confirm password */}
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                required
                className="pr-10"
                disabled={!canChange}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Passwords can be changed once every 7 days. After saving, you will be logged out of all sessions.
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !canChange}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              Save new password
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function InviteDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [role, setRole] = useState<RoleValue>("staff");

  function resetForm() {
    setFormError(null);
    setRole("staff");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const fd = new FormData(e.currentTarget);

    try {
      // Use api (Axios) — token injected automatically by interceptor
      await api.post("/auth/register", {
        firstName: String(fd.get("firstName")).trim(),
        lastName: String(fd.get("lastName")).trim(),
        email: String(fd.get("email")).trim().toLowerCase(),
        password: String(fd.get("password")),
        phone: String(fd.get("phone") || "").trim(),
        role,
      });

      toast.success("User account created successfully.");
      onCreated();
      setOpen(false);
      resetForm();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; errors?: string[] } } };
      const serverMsg =
        axiosErr?.response?.data?.errors?.join(", ") ??
        axiosErr?.response?.data?.message;

      // Friendly message for common errors
      let userMsg = serverMsg ?? "Failed to create user.";
      if (serverMsg?.toLowerCase().includes("already exists") || axiosErr?.response?.data?.message?.includes("409")) {
        userMsg = "A user with this email already exists. Please use a different email.";
      }

      setFormError(userMsg);
      toast.error(userMsg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
      <DialogTrigger asChild>
        <Button className="rounded-xl"><Plus className="size-4" /> Add user</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Create admin user</DialogTitle></DialogHeader>

        {formError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </div>
        )}

        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>First name</Label>
              <Input name="firstName" required />
            </div>
            <div className="space-y-1.5">
              <Label>Last name</Label>
              <Input name="lastName" required />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input name="email" type="email" required />
            </div>
            <div className="space-y-1.5">
              <Label>Phone <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input name="phone" />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input name="password" type="password" required minLength={8}
                placeholder="Min 8 chars, 1 uppercase, 1 number, 1 special" />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as RoleValue)}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLE_VALUES.map((r) => (
                    <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} Create user
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
