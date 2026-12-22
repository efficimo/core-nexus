import { decodeBase64 } from "../code-kit/base64";
import { readJson, renderJson } from "../code-kit/json";
import { fail, ok, type Result } from "../code-kit/result";

/**
 * JWT decoding, never verification: the header and the payload are read,
 * the signature is shown as it is. Checking it needs the issuer's key, and
 * a decoded token proves nothing about who made it. The UI says so.
 */

export type Jwt = {
  header: Record<string, unknown>;
  payload: unknown;
  /** The two parts indented, their numbers and repeated keys as they are in the token. */
  headerText: string;
  payloadText: string;
  /** Claims written twice in the same object: parsers do not all read the same one. */
  duplicates: string[];
  /** The third segment, base64url, untouched. */
  signature: string;
};

export type TimeClaim = { claim: "iat" | "nbf" | "exp"; label: string; date: Date };

export type Validity =
  | { state: "valid"; expiresIn?: number }
  | { state: "expired"; since: number }
  | { state: "not-yet"; in: number }
  | { state: "no-exp" }
  /** An exp or a nbf no Date can hold (beyond the year 275760). */
  | { state: "out-of-range"; claim: "nbf" | "exp" };

type Segment = { value: unknown; text: string; duplicates: string[] };

function segment(part: string, name: string): Result<Segment> {
  const json = decodeBase64(part);
  if (!json.ok) return fail(`${name}: ${json.error}`);
  let value: unknown;
  try {
    value = JSON.parse(json.value);
  } catch {
    return fail(`${name}: not JSON once decoded`);
  }
  const { root, duplicates } = readJson(json.value);
  const text = renderJson(root, "2");
  return text.ok ? ok({ value, text: text.value, duplicates }) : fail(`${name}: ${text.error}`);
}

/** Splits and decodes a compact JWS (`header.payload.signature`); "Bearer " is dropped. */
export function decodeJwt(input: string): Result<Jwt> {
  const token = input.trim().replace(/^Bearer\s+/i, "");
  if (!token) return fail("Paste a token");
  const parts = token.split(".");
  if (parts.length === 5)
    return fail("This is an encrypted token (JWE): it cannot be read without the key");
  if (parts.length !== 3)
    return fail(`A JWT has 3 parts separated by dots, this one has ${parts.length}`);
  const [h, p, signature] = parts as [string, string, string];
  const header = segment(h, "Header");
  if (!header.ok) return header;
  const { value } = header.value;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return fail("Header: not a JSON object");
  }
  const payload = segment(p, "Payload");
  if (!payload.ok) return payload;
  return ok({
    header: value as Record<string, unknown>,
    payload: payload.value.value,
    headerText: header.value.text,
    payloadText: payload.value.text,
    duplicates: [...new Set([...header.value.duplicates, ...payload.value.duplicates])],
    signature,
  });
}

const TIME_LABEL = { iat: "Issued at", nbf: "Not before", exp: "Expires" } as const;

/**
 * The registered time claims present in the payload, as dates (NumericDate:
 * seconds). A number out of the range of dates gives an invalid Date.
 */
export function timeClaims(payload: unknown): TimeClaim[] {
  if (!payload || typeof payload !== "object") return [];
  const p = payload as Record<string, unknown>;
  return (["iat", "nbf", "exp"] as const)
    .filter((c) => typeof p[c] === "number")
    .map((c) => ({ claim: c, label: TIME_LABEL[c], date: new Date((p[c] as number) * 1000) }));
}

/** Whether the token is current at `now` by its nbf and exp claims; durations in ms. */
export function validity(payload: unknown, now: number): Validity {
  const claims = timeClaims(payload);
  const nbf = claims.find((c) => c.claim === "nbf")?.date.getTime();
  const exp = claims.find((c) => c.claim === "exp")?.date.getTime();
  if (Number.isNaN(nbf)) return { state: "out-of-range", claim: "nbf" };
  if (Number.isNaN(exp)) return { state: "out-of-range", claim: "exp" };
  if (nbf !== undefined && now < nbf) return { state: "not-yet", in: nbf - now };
  if (exp === undefined) return { state: "no-exp" };
  if (now >= exp) return { state: "expired", since: now - exp };
  return { state: "valid", expiresIn: exp - now };
}

const UNITS: readonly [string, number][] = [
  ["d", 86_400_000],
  ["h", 3_600_000],
  ["min", 60_000],
  ["s", 1000],
];

/** A duration in ms as its largest unit and the next one when not zero: "3 d 4 h", "2 h", "5 s". */
export function humanDuration(ms: number): string {
  const abs = Math.abs(ms);
  const i = UNITS.findIndex(([, size]) => abs >= size);
  if (i < 0) return "0 s";
  const [name, size] = UNITS[i]!;
  const n = Math.floor(abs / size);
  const next = UNITS[i + 1];
  const m = next ? Math.floor((abs - n * size) / next[1]) : 0;
  return next && m > 0 ? `${n} ${name} ${m} ${next[0]}` : `${n} ${name}`;
}
