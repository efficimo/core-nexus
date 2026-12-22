/** Decimals of a number as written: 0.05 has two, 1e-7 seven. */
function decimals(v: number): number {
  const [mantissa = "", exponent = "0"] = String(v).split("e");
  return Math.max(0, (mantissa.split(".")[1]?.length ?? 0) - Number(exponent));
}

/**
 * `value` on the nearest step counted from `min` (as input[type=range] does),
 * inside the bounds. Written with the decimals of the step and of `min`: 0.3,
 * not 0.30000000000000004.
 */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  const from = Number.isFinite(min) ? min : 0;
  const v = from + Math.round((value - from) / step) * step;
  const digits = Math.min(100, Math.max(decimals(step), decimals(from)));
  return Math.min(max, Math.max(min, Number(v.toFixed(digits))));
}
