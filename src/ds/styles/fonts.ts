import silkscreen400 from "@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff2";
import silkscreen700 from "@fontsource/silkscreen/files/silkscreen-latin-700-normal.woff2";
import vt323 from "@fontsource/vt323/files/vt323-latin-400-normal.woff2";

/**
 * Registers the two interface fonts.
 *
 * They are declared through the FontFace API rather than CSS `@font-face`:
 * Tailwind 4 inlines `@import`s without rebasing `url()`s, and Vite does not
 * rewrite those of a stylesheet it injects inline either — the woff2 ended
 * up requested from a URL the server resolves to `index.html`, so the font
 * failed silently. A JS import goes through the asset pipeline instead: the
 * URL is correct in dev and in production, `base` included.
 *
 * "Nexus Display" is Silkscreen (titles, labels, buttons), in 400 and 700;
 * "Nexus Body" is VT323 (body text, logs, input).
 *
 * `sizeAdjust` brings the fonts back to the metrics of the former
 * Orbitron / Share Tech Mono pair, so the sizes hardcoded in components
 * (`text-[0.5rem]`, …) remain valid: VT323 draws about 40% narrower at the
 * same size.
 */
declare global {
  /* `size-adjust` has been implemented by browsers since 2021 but is missing
     from lib.dom.d.ts. */
  interface FontFaceDescriptors {
    sizeAdjust?: string;
  }
}

const FACES: [family: string, url: string, weight: string, sizeAdjust: string][] = [
  ["Nexus Display", silkscreen400, "400", "100%"],
  ["Nexus Display", silkscreen700, "700", "100%"],
  ["Nexus Body", vt323, "400", "138%"],
];

export function loadFonts(): Promise<unknown> {
  return Promise.all(
    FACES.map(([family, url, weight, sizeAdjust]) => {
      const face = new FontFace(family, `url(${url}) format("woff2")`, {
        style: "normal",
        weight,
        display: "swap",
        sizeAdjust,
      });
      document.fonts.add(face);
      // A loading failure must not prevent the application from starting:
      // the monospace fallback takes over.
      return face.load().catch(() => undefined);
    }),
  );
}
