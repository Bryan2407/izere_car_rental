import { useState, useEffect } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Loader2, Lock, Mail, AlertCircle } from "lucide-react";

import izereLogo from "@/assets/izere-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Admin Login — Izere Car Rental" },
      { name: "description", content: "Sign in to the Izere Car Rental admin panel." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const { login, isLoggingIn, loginError, isAuthenticated } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Already logged in → go straight to admin
  useEffect(() => {
    if (isAuthenticated) {
      void navigate({ to: "/admin", replace: true });
    }
  }, [isAuthenticated, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await login(email, password);
      toast.success("Signed in successfully.");
      await navigate({ to: "/admin" });
    } catch {
      // error is already stored in loginError from context
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface/50 px-4 py-12">
      <Card className="w-full max-w-md gap-0 rounded-3xl border-border/70 p-8 shadow-card">
        <div className="flex flex-col items-center text-center">
          <img src={izereLogo.url} alt="Izere Car Rental" className="h-10 w-auto object-contain sm:h-12" />
          <h1 className="mt-4 text-xl font-extrabold tracking-tight">Admin Panel</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to manage the fleet and reservations.
          </p>
        </div>

        {loginError && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span>{loginError}</span>
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="adminemail@gmail.com"
                className="h-11 pl-9"
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 pl-9"
                required
                autoComplete="current-password"
              />
            </div>
          </div>

          <Button type="submit" className="h-11 w-full" disabled={isLoggingIn}>
            {isLoggingIn && <Loader2 className="size-4 animate-spin" />}
            {isLoggingIn ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link to="/" className="font-semibold text-primary hover:underline">
            ← Back to website
          </Link>
        </p>
      </Card>
    </div>
  );
}
