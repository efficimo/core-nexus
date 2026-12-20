import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Storybook's Vite config: the application's, without the PWA (service
 * worker), the TanStack route generator or the 404 copy, none of which is
 * needed to render isolated components.
 */
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? "dev"),
    __BUILD_ID__: JSON.stringify("storybook"),
  },
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: {
      "@core-nexus": path.resolve(import.meta.dirname, "../src"),
    },
  },
});
