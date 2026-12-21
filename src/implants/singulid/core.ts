/**
 * UUIDs of RFC 9562: v4 (random) and v7 (Unix time in ms, then random:
 * sortable, the one to pick for database keys). Randomness comes from
 * crypto.getRandomValues; the functions take it as a parameter so the tests
 * can fix it.
 */
export type Random = (n: number) => Uint8Array;

export const cryptoRandom: Random = (n) => crypto.getRandomValues(new Uint8Array(n));

export const VERSIONS = ["v4", "v7"] as const;
export type Version = (typeof VERSIONS)[number];

function format(b: Uint8Array): string {
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function stamp(b: Uint8Array, version: number): Uint8Array {
  b[6] = (b[6]! & 0x0f) | (version << 4);
  b[8] = (b[8]! & 0x3f) | 0x80; // variant 10xx
  return b;
}

export function uuidV4(random: Random = cryptoRandom): string {
  return format(stamp(random(16), 4));
}

/** v7: 48 bits of Unix ms, then version, then random bits. */
export function uuidV7(nowMs: number, random: Random = cryptoRandom): string {
  const b = random(16);
  let t = Math.max(0, Math.floor(nowMs));
  for (let i = 5; i >= 0; i--) {
    b[i] = t % 256;
    t = Math.floor(t / 256);
  }
  return format(stamp(b, 7));
}

export type Style = { upper: boolean; hyphens: boolean; braces: boolean };

export function styleUuid(uuid: string, style: Style): string {
  let s = style.hyphens ? uuid : uuid.replace(/-/g, "");
  if (style.upper) s = s.toUpperCase();
  return style.braces ? `{${s}}` : s;
}

/**
 * `count` UUIDs of a version. The v7 ones of one batch share the same
 * millisecond: no counter (RFC 9562 method 1), so they are not ordered
 * among themselves, only against other milliseconds.
 */
export function generate(
  version: Version,
  count: number,
  nowMs: number,
  random: Random = cryptoRandom,
): string[] {
  return Array.from({ length: count }, () =>
    version === "v4" ? uuidV4(random) : uuidV7(nowMs, random),
  );
}

export type Inspection =
  | { ok: false; error: string }
  | {
      ok: true;
      canonical: string;
      version: number;
      variant: "NCS" | "RFC 9562" | "Microsoft" | "Future";
      /** v1, v6 and v7 carry their creation time. */
      time?: Date;
      special?: "nil" | "max";
    };

/** Reads a UUID in any common spelling (braces, urn:uuid:, no hyphens, any case). */
export function inspectUuid(input: string): Inspection {
  const hex = input
    .trim()
    .replace(/^urn:uuid:/i, "")
    .replace(/^\{(.*)\}$/, "$1")
    .replace(/-/g, "")
    .toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex))
    return { ok: false, error: "Not a UUID: 32 hex digits expected" };
  const canonical = format(Uint8Array.from(hex.match(/../g)!, (h) => Number.parseInt(h, 16)));
  if (/^0+$/.test(hex)) return { ok: true, canonical, version: 0, variant: "NCS", special: "nil" };
  if (/^f+$/.test(hex))
    return { ok: true, canonical, version: 15, variant: "Future", special: "max" };
  const version = Number.parseInt(hex[12]!, 16);
  const v = Number.parseInt(hex[16]!, 16);
  const variant = v < 8 ? "NCS" : v < 12 ? "RFC 9562" : v < 14 ? "Microsoft" : "Future";
  let time: Date | undefined;
  if (variant === "RFC 9562") {
    if (version === 7) time = new Date(Number.parseInt(hex.slice(0, 12), 16));
    if (version === 1 || version === 6) {
      // 60-bit count of 100 ns since 1582-10-15.
      const t60 =
        version === 1
          ? hex.slice(13, 16) + hex.slice(8, 12) + hex.slice(0, 8)
          : hex.slice(0, 12) + hex.slice(13, 16);
      const ms = Number(BigInt(`0x${t60}`) / 10_000n) - 12_219_292_800_000;
      time = new Date(ms);
    }
  }
  return { ok: true, canonical, version, variant, time };
}
