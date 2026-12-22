/**
 * Identifier and text case conversions. The words are found in any
 * spelling: camelCase humps, acronyms (XMLHttpRequest: XML, Http,
 * Request), separators (space, _, -, ., /); digits stay with the word
 * they follow (v2, utf8) or lead (2fa). Each line is
 * converted on its own, so a list of names converts in one paste.
 *
 * A letter carries its combining marks (\p{M}): the vowels of Hindi, the
 * accents that have no composed letter.
 */

const LU = "(?:\\p{Lu}\\p{M}*)";
const LL = "(?:\\p{Ll}\\p{M}*)";
const LO = "(?:\\p{Lo}\\p{M}*)";
const WORD = new RegExp(
  `${LU}+(?!\\p{M}*\\p{Ll})\\p{N}*|${LU}?${LL}+\\p{N}*|${LO}+\\p{N}*|\\p{N}+${LL}*`,
  "gu",
);

/** The words of a text, in composed form (NFC): "é" typed as "e" and an accent is one letter. */
export function words(text: string): string[] {
  return text.normalize("NFC").match(WORD) ?? [];
}

const lower = (w: string) => w.toLowerCase();
const upper = (w: string) => w.toUpperCase();
const capital = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

export const CASES = [
  {
    id: "camel",
    label: "camelCase",
    convert: (w: string[]) => w.map((x, i) => (i ? capital(x) : lower(x))).join(""),
  },
  { id: "pascal", label: "PascalCase", convert: (w: string[]) => w.map(capital).join("") },
  { id: "snake", label: "snake_case", convert: (w: string[]) => w.map(lower).join("_") },
  { id: "constant", label: "CONSTANT_CASE", convert: (w: string[]) => w.map(upper).join("_") },
  { id: "kebab", label: "kebab-case", convert: (w: string[]) => w.map(lower).join("-") },
  { id: "train", label: "Train-Case", convert: (w: string[]) => w.map(capital).join("-") },
  { id: "dot", label: "dot.case", convert: (w: string[]) => w.map(lower).join(".") },
  { id: "path", label: "path/case", convert: (w: string[]) => w.map(lower).join("/") },
  { id: "title", label: "Title Case", convert: (w: string[]) => w.map(capital).join(" ") },
  {
    id: "sentence",
    label: "Sentence case",
    convert: (w: string[]) => w.map((x, i) => (i ? lower(x) : capital(x))).join(" "),
  },
  { id: "lower", label: "lower case", convert: (w: string[]) => w.map(lower).join(" ") },
  { id: "upper", label: "UPPER CASE", convert: (w: string[]) => w.map(upper).join(" ") },
] as const;

export type CaseId = (typeof CASES)[number]["id"];

/** Converts each line of `text` to the case; blank lines stay blank. */
export function convertCase(text: string, id: CaseId): string {
  const c = CASES.find((x) => x.id === id)!;
  return text
    .split("\n")
    .map((line) => c.convert(words(line)))
    .join("\n");
}

/** Every case of the text, for the table of results. */
export function allCases(text: string): { id: CaseId; label: string; value: string }[] {
  return CASES.map((c) => ({ id: c.id, label: c.label, value: convertCase(text, c.id) }));
}
