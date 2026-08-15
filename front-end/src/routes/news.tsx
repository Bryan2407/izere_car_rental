import { createFileRoute, redirect } from "@tanstack/react-router";

// Public news page removed — news is managed exclusively in the admin panel.
// Redirect anyone who lands here to the homepage.
export const Route = createFileRoute("/news")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
  component: () => null,
});
