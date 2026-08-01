import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(process.cwd(), "src") },
  },
  build: {
    // The Daily SDK is large; splitting it keeps the marketing site's first
    // paint fast for visitors who never open a classroom.
    rollupOptions: {
      output: {
        manualChunks: {
          daily: ["@daily-co/daily-js"],
          supabase: ["@supabase/supabase-js"],
          vendor: ["react", "react-dom", "react-router-dom"],
        },
      },
    },
  },
});
