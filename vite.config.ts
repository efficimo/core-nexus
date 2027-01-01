import { defineConfig, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";
import { copyFileSync } from "fs";
import { PHOSPHORS, type Phosphor } from "./src/ds/styles/phosphors";
import { pixelGrids } from "./src/ds/vite";
import { phosphorBootScript } from "./src/store/phosphorBoot";

const base = process.env.VITE_BASE_PATH || "/";

/**
 * The web app manifest in a phosphor: its colours, its icons (white at the
 * root, the others under icons/<phosphor>/, scripts/gen-icons.mjs). White
 * is manifest.webmanifest (vite-plugin-pwa); the others are written next to
 * it as manifest-<phosphor>.webmanifest, and the page points at the one of
 * the stored phosphor (phosphorBoot.ts). One `id` for all: switching the
 * phosphor updates the installed app, it does not make another one.
 */
function manifest(phosphor: Phosphor) {
  const dir = phosphor === "white" ? "" : `icons/${phosphor}/`;
  const { ink } = PHOSPHORS[phosphor];
  return {
    id: base,
    name: "Core Nexus",
    short_name: "CoreNexus",
    description: "Pixel Architect dashboard",
    theme_color: ink,
    background_color: ink,
    display: "standalone" as const,
    start_url: base,
    scope: base,
    icons: [
      { src: `${dir}pwa-64x64.png`, sizes: "64x64", type: "image/png" },
      { src: `${dir}pwa-192x192.png`, sizes: "192x192", type: "image/png" },
      { src: `${dir}pwa-512x512.png`, sizes: "512x512", type: "image/png" },
      {
        src: `${dir}maskable-icon-512x512.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

/** 404.html, a copy of index.html: GitHub Pages serves it for every route. */
function copy404(): Plugin {
  let outDir = "";
  return {
    name: "copy-404",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      copyFileSync(path.join(outDir, "index.html"), path.join(outDir, "404.html"));
    },
  };
}

export default defineConfig(({ command }) => ({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? "dev"),
    // Fixed in development: a new one signs out (src/boot.ts) at every start.
    __BUILD_ID__: JSON.stringify(command === "build" ? Date.now().toString() : "dev"),
  },
  plugins: [
    pixelGrids(),
    tailwindcss(),
    react(),
    tanstackRouter(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      base,
      manifest: manifest("white"),
      workbox: {
        // The squads page is a file of its own, not a route of the app.
        navigateFallbackDenylist: [/\/squads(\/|$)/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,webmanifest}"],
        runtimeCaching: [
          {
            urlPattern: /\/data\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "nexus-data",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
    {
      // The manifests of the other phosphors, next to manifest.webmanifest.
      name: "phosphor-manifests",
      apply: "build",
      generateBundle() {
        for (const phosphor of Object.keys(PHOSPHORS) as Phosphor[]) {
          if (phosphor === "white") continue;
          this.emitFile({
            type: "asset",
            fileName: `manifest-${phosphor}.webmanifest`,
            source: JSON.stringify(manifest(phosphor)),
          });
        }
      },
    },
    {
      // The stored phosphor on <html> before the first render (no flash).
      name: "phosphor-boot",
      transformIndexHtml: () => [
        { tag: "script", children: phosphorBootScript(), injectTo: "head" },
      ],
    },
    copy404(),
  ],
  build: {
    rolldownOptions: {
      // The app, and the public page of the squads next to it (/squads/).
      input: {
        main: path.resolve(__dirname, "index.html"),
        squads: path.resolve(__dirname, "squads/index.html"),
      },
    },
  },
  resolve: {
    alias: {
      "@core-nexus": path.resolve(__dirname, "./src"),
    },
  },
}));
