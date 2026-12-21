import { bytesToBase64 } from "../code-kit/base64";

/**
 * Digests by WebCrypto (crypto.subtle), the browser's own implementation.
 * WebCrypto has no MD5: it is broken and the platform left it out; SHA-1 is
 * kept for checksums and git, and flagged as unfit for security.
 */
export const ALGORITHMS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

export const ENCODINGS = ["hex", "HEX", "base64"] as const;
export type Encoding = (typeof ENCODINGS)[number];

/** Bytes as lowercase hexadecimal. */
export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function encodeDigest(bytes: Uint8Array, encoding: Encoding): string {
  if (encoding === "base64") return bytesToBase64(bytes);
  const hex = toHex(bytes);
  return encoding === "HEX" ? hex.toUpperCase() : hex;
}

/** The digest of some bytes, or of a text through its UTF-8 bytes. */
export async function digest(
  input: string | Uint8Array,
  algorithm: Algorithm,
): Promise<Uint8Array> {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  return new Uint8Array(await crypto.subtle.digest(algorithm, bytes as BufferSource));
}

/** Every algorithm's digest of the input, encoded. */
export async function digestAll(
  input: string | Uint8Array,
  encoding: Encoding,
): Promise<Record<Algorithm, string>> {
  const entries = await Promise.all(
    ALGORITHMS.map(async (a) => [a, encodeDigest(await digest(input, a), encoding)] as const),
  );
  return Object.fromEntries(entries) as Record<Algorithm, string>;
}

/**
 * Which digest an expected value matches, whatever its case, spacing or
 * encoding (hex or Base64); `null` when none does. For checking a download
 * against its published checksum.
 */
export function matchDigest(
  expected: string,
  hexDigests: Record<Algorithm, string>,
): Algorithm | null {
  const e = expected.trim().replace(/\s+/g, "");
  if (!e) return null;
  for (const a of ALGORITHMS) {
    const hex = hexDigests[a];
    if (e.toLowerCase() === hex) return a;
    const bytes = Uint8Array.from(hex.match(/../g) ?? [], (h) => Number.parseInt(h, 16));
    if (e === bytesToBase64(bytes)) return a;
  }
  return null;
}
