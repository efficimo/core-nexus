import { type RefObject, useLayoutEffect, useRef } from "react";

/**
 * Replays the error shake (`pinput-error`) on `el` each time `shakeKey`
 * changes, without remounting the control. Undefined, and the value at
 * mount, shake nothing: a field rendered already invalid does not shake.
 * Internal to the inputs, not exported.
 */
export function useShake(el: RefObject<HTMLElement | null>, shakeKey: unknown): void {
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const box = el.current;
    if (!box || shakeKey === undefined) return;
    box.classList.remove("pinput-error");
    void box.offsetWidth;
    box.classList.add("pinput-error");
  }, [el, shakeKey]);
}
