import { useCallback, useState } from "react";

/**
 * A value the application holds (`value`) or that the component keeps on its
 * own while `value` is undefined, from `initial`. The setter calls `onChange`
 * in both cases.
 */
export function useControlled<T, Next extends T = T>(
  value: T | undefined,
  initial: Next,
  onChange?: (next: Next) => void,
): readonly [value: T, set: (next: Next) => void] {
  const [own, setOwn] = useState<T>(initial);
  const controlled = value !== undefined;
  const set = useCallback(
    (next: Next) => {
      if (!controlled) setOwn(() => next);
      onChange?.(next);
    },
    [controlled, onChange],
  );
  return [controlled ? value : own, set];
}
