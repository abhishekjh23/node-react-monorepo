import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Tailwind v4 runs as a Vite plugin, so there is no PostCSS config and no
  // tailwind.config.js — the theme lives in src/index.css.
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
});
