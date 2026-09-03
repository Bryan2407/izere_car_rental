import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarDays,
  Car,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  PieChart,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  UsersRound,
  X,
} from "lucide-react";

import izereLogo from "@/assets/izere-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { bookingsApi, type ApiBooking } from "@/lib/api";
import { toast } from "sonner";

export const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/bookings", label: "Reservations", icon: CalendarDays },
  { to: "/admin/vehicles", label: "Rental Vehicles", icon: Car },
  { to: "/admin/sales", label: "Cars for Sale", icon: ShoppingBag },
  { to: "/admin/customers", label: "Customers", icon: UsersRound },
  { to: "/admin/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/news", label: "News", icon: Newspaper },
  { to: "/admin/reports", label: "Reports", icon: PieChart },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/settings", label: "Settings", icon: Settings },
] as const;

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {NAV.map((item) => {
        const active = item.to === "/admin" ? pathname === "/admin" : pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-card"
                : "text-muted-foreground hover:bg-surface hover:text-foreground",
            )}
          >
            <item.icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ onNavigate, onSignOut }: { onNavigate?: () => void; onSignOut?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border/70 px-4 py-4">
        <img src={izereLogo.url} alt="Izere Car Rental" className="h-10 w-auto object-contain sm:h-12" />
        <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          Admin
        </span>
      </div>
      <ScrollArea className="flex-1">
        <SidebarNav onNavigate={onNavigate} />
      </ScrollArea>
      <div className="border-t border-border/70 p-3">
        <button
          type="button"
          onClick={() => { onNavigate?.(); onSignOut?.(); }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
        >
          <LogOut className="size-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}

const CITIES = [] as string[]; // kept for type compat

function GlobalSearch() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  // Simple local nav search — bookings/customers/vehicles still come from mock
  // until those pages are migrated to real API (next step)
  const hits = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const pages = NAV.filter((n) => n.label.toLowerCase().includes(term));
    return pages.slice(0, 5).map((p) => ({
      label: p.label,
      sub: "Go to page",
      to: p.to,
    }));
  }, [q]);

  return (
    <Popover open={hits.length > 0}>
      <PopoverTrigger asChild>
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pages, bookings, vehicles…"
            className="h-10 rounded-xl pl-9"
            aria-label="Global search"
          />
        </div>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(28rem,90vw)] p-1" onOpenAutoFocus={(e) => e.preventDefault()}>
        {hits.map((h, i) => (
          <button
            key={`${h.label}-${i}`}
            type="button"
            onClick={() => {
              setQ("");
              void navigate({ to: h.to });
            }}
            className="flex w-full flex-col items-start rounded-lg px-3 py-2 text-left hover:bg-surface"
          >
            <span className="text-sm font-semibold">{h.label}</span>
            <span className="text-xs text-muted-foreground">{h.sub}</span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function NotificationBell() {
  const { data } = useQuery({
    queryKey: ["bookings", "pending-notifications"],
    queryFn: () =>
      bookingsApi.list({
        status: "pending",
        limit: 100,
        sort: "createdAt",
        order: "desc",
      }),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
  const bookings = data?.data ?? [];
  const pagination = data?.pagination as { total?: unknown } | undefined;
  const unread = typeof pagination?.total === "number" ? pagination.total : bookings.length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-xl"
          aria-label={unread > 0 ? `${unread} pending reservations` : "Notifications"}
        >
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-primary-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border/70 px-4 py-3">
          <p className="text-sm font-bold">Notification centre</p>
          <p className="text-xs text-muted-foreground">
            {unread === 0
              ? "No pending reservations"
              : `${unread} pending ${unread === 1 ? "reservation" : "reservations"}`}
          </p>
        </div>
        <ScrollArea className="max-h-80">
          {bookings.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              There are no new reservations to review.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {bookings.map((booking) => (
                <li key={booking.id} className="bg-surface/60">
                  <Link
                    to="/admin/bookings/$code"
                    params={{ code: booking.bookingCode }}
                    className="block px-4 py-3 transition-colors hover:bg-surface"
                  >
                    <p className="text-xs font-bold uppercase tracking-wide text-primary">New reservation</p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {booking.bookingCode} · {bookingCustomerName(booking)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Created {new Date(booking.createdAt).toLocaleDateString()}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

function bookingCustomerName(booking: ApiBooking): string {
  if (typeof booking.customer === "object" && booking.customer) {
    return `${booking.customer.firstName} ${booking.customer.lastName}`.trim();
  }
  return "Customer";
}

function Breadcrumbs() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const parts = pathname.split("/").filter(Boolean).slice(1);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Link to="/admin" className="font-semibold hover:text-foreground">
        Admin
      </Link>
      {parts.map((p, i) => (
        <span key={p + i} className="flex items-center gap-1.5">
          <span>/</span>
          <span className="capitalize text-foreground">{p.replace(/-/g, " ")}</span>
        </span>
      ))}
    </nav>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    toast.success("Signed out successfully.");
    await navigate({ to: "/admin/login" });
  }

  const displayName = user
    ? `${user.firstName} ${user.lastName}`
    : "Admin";
  const initials = user
    ? `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase()
    : "IA";
  const email = user?.email ?? "";

  return (
    <div className="min-h-screen bg-surface/40">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border/70 bg-background lg:block">
        <SidebarBody onSignOut={handleSignOut} />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/90 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetTitle className="sr-only">Admin navigation</SheetTitle>
                <SidebarBody onNavigate={() => setMobileOpen(false)} onSignOut={handleSignOut} />
              </SheetContent>
            </Sheet>

            <div className="hidden flex-1 sm:block">
              <GlobalSearch />
            </div>
            <div className="flex-1 sm:hidden" />

            <NotificationBell />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-xl p-1 hover:bg-surface" aria-label="Account">
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden text-left text-xs leading-tight md:block">
                    <span className="block font-bold">{displayName}</span>
                    <span className="block text-muted-foreground capitalize">{user?.role ?? "Admin"}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>{email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/admin/settings">
                    <Settings className="size-4" /> Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/">
                    <ShieldCheck className="size-4" /> View public site
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="flex items-center gap-3 border-t border-border/60 px-4 py-2 sm:px-6">
            <Breadcrumbs />
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

export { X };
