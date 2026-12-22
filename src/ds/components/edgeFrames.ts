/** A size in CSS pixels. */
export type Size = { readonly width: number; readonly height: number };

/** `v` up to the next multiple of `unit`. */
export function snapUp(v: number, unit: number): number {
  return Math.ceil(v / unit - 1e-6) * unit;
}

/**
 * The sizes an EdgeCard goes through from `from` to `to`, one per tick, the
 * last one being `to`. One dimension at a time: it lengthens, then it grows
 * (its height); to close, the height goes first. Each size is a whole number
 * of `px`. A dimension that does not change leaves its ticks to the other.
 */
export function edgeFrames(from: Size, to: Size, ticks: number, px: number): Size[] {
  const total = Math.max(1, Math.round(ticks));
  const wide = from.width !== to.width;
  const tall = from.height !== to.height;
  if (!wide && !tall) return [to];
  const opening = to.height > from.height || (!tall && to.width > from.width);
  // Both change: half of the ticks each, one at least.
  const first = wide && tall ? Math.max(1, Math.ceil(total / 2)) : total;
  const second = wide && tall ? Math.max(1, total - first) : 0;
  const run = (a: number, b: number, n: number) =>
    Array.from({ length: n }, (_, i) =>
      i === n - 1 ? b : Math.round((a + ((b - a) * (i + 1)) / n) / px) * px,
    );
  const widths = (n: number, height: number) =>
    run(from.width, to.width, n).map((width) => ({ width, height }));
  const heights = (n: number, width: number) =>
    run(from.height, to.height, n).map((height) => ({ width, height }));
  if (!tall) return widths(first, to.height);
  if (!wide) return heights(first, to.width);
  return opening
    ? [...widths(first, from.height), ...heights(second, to.width)]
    : [...heights(first, from.width), ...widths(second, to.height)];
}
