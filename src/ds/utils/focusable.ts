const FOCUSABLE = [
  "a[href]",
  "area[href]",
  "button",
  "input:not([type='hidden'])",
  "select",
  "textarea",
  "summary",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]",
]
  // `:disabled`, not the attribute: a disabled fieldset disables what it holds.
  .map((s) => `${s}:not(:disabled, [tabindex^='-'], [inert] *)`)
  .join(", ");

/**
 * The elements of `root` that the Tab key reaches, in document order: neither
 * disabled, nor inert, nor hidden.
 */
export function focusables(root: Element): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(shown);
}

/** Whether the Tab key reaches anything inside `root`; stops at the first one. */
export function hasFocusable(root: Element): boolean {
  for (const el of root.querySelectorAll(FOCUSABLE)) if (shown(el)) return true;
  return false;
}

const shown = (el: Element) => el.checkVisibility({ visibilityProperty: true });
