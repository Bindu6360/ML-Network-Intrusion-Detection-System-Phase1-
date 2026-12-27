import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, "/");
          if (
            normalizedId.includes("/node_modules/recharts/") ||
            /\/node_modules\/d3-[^/]+\//.test(normalizedId)
          ) {
            return "charts";
          }
          if (normalizedId.includes("/node_modules/lucide-react/")) {
            return "icons";
          }
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalizedId)) {
            return "react-vendor";
          }
          return undefined;
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
