import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "query-forms": ["@tanstack/react-query", "react-hook-form", "@hookform/resolvers", "zod"],
          "maps-vendor": ["leaflet", "react-leaflet"],
          "charts-vendor": ["recharts"],
          "cognito-vendor": ["amazon-cognito-identity-js"],
        },
      },
    },
  },
});
