import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The reflective card loads on demand. Avoid a dev reload on its first tap.
  optimizeDeps: { include: ["@hugeicons/react", "@hugeicons/core-free-icons"] },
  publicDir: "./static",
  // Absolute base required for Vercel / SPA deep links
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
