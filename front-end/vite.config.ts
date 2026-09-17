// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    build: {
      // No source maps in production — reduces bundle size and avoids leaking source
      sourcemap: false,
      // Improve chunk splitting for better caching
      rollupOptions: {
        output: {
          manualChunks: (id) => {
            // Vendor: react core
            if (id.includes("node_modules/react") || id.includes("node_modules/react-dom")) {
              return "vendor-react";
            }
            // Vendor: tanstack
            if (id.includes("node_modules/@tanstack")) {
              return "vendor-tanstack";
            }
            // Vendor: radix-ui (large — split out)
            if (id.includes("node_modules/@radix-ui")) {
              return "vendor-radix";
            }
            // Vendor: recharts (admin only — split out)
            if (id.includes("node_modules/recharts") || id.includes("node_modules/d3")) {
              return "vendor-charts";
            }
            // Everything else stays in default chunks
          },
        },
      },
    },
  },
});
