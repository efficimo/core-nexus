import { PHOSPHORS } from "../ds/styles/phosphors";

/**
 * The stored phosphor before the first render. React reads localStorage
 * only once the bundle has run: until then the page would show in the
 * CSS defaults, white on black, then switch. index.html therefore carries
 * this small script, inline, synchronous and without dependency, written
 * by vite.config.ts from PHOSPHORS: one source for the colours.
 * Pure module, relative imports only: vite.config.ts loads it.
 */
export const PHOSPHOR_KEY = "#core-nexus/phosphor";

/** The inline script: --ink and --paper on <html>, and the theme-color meta. */
export function phosphorBootScript(): string {
  const colors = JSON.stringify(PHOSPHORS);
  const key = JSON.stringify(PHOSPHOR_KEY);
  return `(function(){try{var c=${colors},k=localStorage.getItem(${key});if(!k||!Object.prototype.hasOwnProperty.call(c,k))return;var p=c[k],s=document.documentElement.style;s.setProperty("--ink",p.ink);s.setProperty("--paper",p.paper);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",p.ink)}catch(e){}})();`;
}
