import { decodeBase64, encodeBase64 } from "../code-kit/base64";
import { fail, ok, type Result } from "../code-kit/result";

export const CODECS = ["base64", "base64url", "url-component", "url-full", "url-form"] as const;
export type Codec = (typeof CODECS)[number];

export const CODEC_LABEL: Record<Codec, string> = {
  base64: "Base64",
  base64url: "Base64url",
  "url-component": "URL component",
  "url-full": "Full URL",
  "url-form": "Form",
};

export const CODEC_HINT: Record<Codec, string> = {
  base64: "Standard alphabet (+ /) with = padding, over the UTF-8 bytes.",
  base64url: "URL-safe alphabet (- _), no padding: JWT, URLs, file names.",
  "url-component": "encodeURIComponent: a query value or a path segment (escapes / ? & =).",
  "url-full": "encodeURI: a whole URL, keeps its structure (: / ? & = #).",
  "url-form": "application/x-www-form-urlencoded: like a component, spaces as +.",
};

/** Encodes `text` with the codec. Cannot fail, except on a lone surrogate in URL codecs. */
export function encode(text: string, codec: Codec): Result<string> {
  try {
    switch (codec) {
      case "base64":
        return ok(encodeBase64(text));
      case "base64url":
        return ok(encodeBase64(text, true));
      case "url-component":
        return ok(encodeURIComponent(text));
      case "url-full":
        return ok(encodeURI(text));
      case "url-form":
        return ok(encodeURIComponent(text).replace(/%20/g, "+"));
    }
  } catch {
    return fail("The text holds a lone surrogate, which has no UTF-8 encoding");
  }
}

/** Decodes `text`; both Base64 codecs accept either alphabet. */
export function decode(text: string, codec: Codec): Result<string> {
  if (codec === "base64" || codec === "base64url") return decodeBase64(text);
  try {
    if (codec === "url-full") return ok(decodeURI(text));
    const plus = codec === "url-form" ? text.replace(/\+/g, " ") : text;
    return ok(decodeURIComponent(plus));
  } catch {
    const lone = text.search(/%(?![0-9a-fA-F]{2})/);
    return fail(
      lone >= 0
        ? `Malformed percent-encoding: "%" at position ${lone + 1} is not followed by two hex digits`
        : "Malformed percent-encoding: the escaped bytes are not UTF-8",
    );
  }
}
