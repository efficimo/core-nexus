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

/**
 * The icons and the manifest of a phosphor (scripts/gen-icons.mjs, and the
 * manifests of vite.config.ts): white at the root, the others under
 * icons/<phosphor>/ and manifest-<phosphor>.webmanifest. Any other href is
 * kept. Self-contained, written for the inline script too (no helper, no
 * modern syntax): the boot script carries its source.
 */
export function phosphorHref(href: string, phosphor: string): string {
  var file =
    /^(.*?\/)?(?:icons\/[a-z]+\/)?(favicon\.ico|icon\.svg|apple-touch-icon-180x180\.png)$/.exec(
      href,
    );
  if (file)
    return (file[1] || "") + (phosphor === "white" ? "" : "icons/" + phosphor + "/") + file[2];
  var manifest = /^(.*\/)?manifest(?:-[a-z]+)?\.webmanifest$/.exec(href);
  if (manifest) {
    return (
      (manifest[1] || "") +
      "manifest" +
      (phosphor === "white" ? "" : "-" + phosphor) +
      ".webmanifest"
    );
  }
  return href;
}

/** The links that follow the phosphor: tab icons, home-screen icon, manifest. */
export const PHOSPHOR_LINKS = 'link[rel~="icon"],link[rel="apple-touch-icon"],link[rel="manifest"]';

/** Points the icon and manifest links of `doc` at the set of `phosphor`. */
export function applyPhosphorLinks(
  doc: Pick<Document, "querySelectorAll">,
  phosphor: string,
): void {
  for (const link of doc.querySelectorAll(PHOSPHOR_LINKS)) {
    const href = link.getAttribute("href");
    if (href) link.setAttribute("href", phosphorHref(href, phosphor));
  }
}

/**
 * The inline script: --ink and --paper on <html>, the theme-color meta, and
 * the icon links already in the page (the manifest link may come later: the
 * app points it once mounted, AppPixelStyle).
 */
export function phosphorBootScript(): string {
  const colors = JSON.stringify(PHOSPHORS);
  const key = JSON.stringify(PHOSPHOR_KEY);
  const links = JSON.stringify(PHOSPHOR_LINKS);
  return `(function(){try{var c=${colors},k=localStorage.getItem(${key});if(!k||!Object.prototype.hasOwnProperty.call(c,k))return;var p=c[k],s=document.documentElement.style;s.setProperty("--ink",p.ink);s.setProperty("--paper",p.paper);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",p.ink);var h=${phosphorHref.toString()},l=document.querySelectorAll(${links});for(var i=0;i<l.length;i++){var a=l[i].getAttribute("href");if(a)l[i].setAttribute("href",h(a,k))}}catch(e){}})();`;
}
