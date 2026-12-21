import { fail, ok, type Result } from "./result";

/**
 * Base64 over UTF-8, shared by the Base64 & URL and JWT implants. btoa and
 * atob only take Latin-1 strings: the text goes through TextEncoder first,
 * so "é" or an emoji encode as their UTF-8 bytes, as every other tool does.
 */

/** Bytes to standard Base64 (or base64url: `-_`, no padding). */
export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let binary = "";
  // In chunks: String.fromCharCode(...bytes) overflows the stack on large input.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  const b64 = btoa(binary);
  return urlSafe ? b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : b64;
}

/** Text to Base64 through its UTF-8 bytes. */
export function encodeBase64(text: string, urlSafe = false): string {
  return bytesToBase64(new TextEncoder().encode(text), urlSafe);
}

/**
 * Base64 or base64url to bytes. Whitespace and line breaks are ignored (MIME
 * wraps at 76), padding is optional; any other character is an error that
 * names it and its position.
 */
export function base64ToBytes(input: string): Result<Uint8Array> {
  const clean = input.replace(/\s+/g, "");
  const bad = clean.search(/[^A-Za-z0-9+/\-_=]/);
  if (bad >= 0) return fail(`Invalid character "${clean[bad]}" at position ${bad + 1}`);
  const body = clean.replace(/=+$/, "");
  if (body.includes("=")) return fail("Padding (=) can only end the input");
  if (body.length % 4 === 1)
    return fail("Truncated input: the length is not a valid Base64 length");
  const std = body.replace(/-/g, "+").replace(/_/g, "/");
  const padded = std + "=".repeat((4 - (std.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return ok(bytes);
}

/** UTF-8 bytes to text, or an error when they are not valid UTF-8 (binary data). */
export function utf8Text(bytes: Uint8Array): Result<string> {
  try {
    return ok(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return fail(`The decoded ${bytes.length} bytes are not UTF-8 text (binary data?)`);
  }
}

/** Base64 or base64url to text. */
export function decodeBase64(input: string): Result<string> {
  const bytes = base64ToBytes(input);
  return bytes.ok ? utf8Text(bytes.value) : bytes;
}
