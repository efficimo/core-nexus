import { readFileSync } from "node:fs";
import type { StorybookConfig } from "@storybook/react-vite";

/** The DS titles in pyramid order (shared with scripts/check-story-titles.mjs). */
const DS_ORDER: string[] = JSON.parse(
  readFileSync(new URL("./ds-order.json", import.meta.url), "utf8"),
);

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  framework: {
    name: "@storybook/react-vite",
    options: {
      builder: { viteConfigPath: ".storybook/vite.config.ts" },
    },
  },
  core: { disableTelemetry: true },
  // Sidebar order, applied by the server since Storybook 11 (the preview's
  // `parameters.options.storySort` is no longer read). Two roots, "Design
  // System" first, then "Core Nexus" (scripts/check-story-titles.mjs keeps
  // every title under one of them). The DS titles carry no number: their
  // order is the pyramid, from the tokens up, listed in ds-order.json (the
  // same check refuses a DS title missing from it). Anything not listed
  // falls back to alphabetical order, after the listed ones. Stories of one
  // file keep their declaration order.
  storySorts: [
    { method: "alphabetical", order: ["Design System", DS_ORDER, "Core Nexus"] },
  ],
};

export default config;
