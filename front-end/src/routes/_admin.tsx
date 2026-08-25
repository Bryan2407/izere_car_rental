import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { tokenStore } from "@/lib/api";

export const Route = createFileRoute("/_admin")({
  component: AdminShellRoute,
});

function AdminShellRoute() {
  const navigate = useNavigate();

  useEffect(() => {
    // Runs only on the client. If no JWT → go to login immediately.
    if (!tokenStore.get()) {
      void navigate({ to: "/admin/login", replace: true });
    }
  }, [navigate]);

  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}
