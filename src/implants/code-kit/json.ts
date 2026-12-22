import { fail, ok, type Result } from "./result";

/**
 * A JSON text as a tree that keeps what JSON.parse loses: the numbers as
 * they are written (12345678901234567890, 1.0, 1e400), the order of the keys
 * and the keys written twice. Read and written without recursion: neither a
 * long array nor a deep nesting overflows the stack.
 */
export type JsonNode =
  /** `raw`: the literal, as it goes in the output. */
  | { kind: "string" | "number" | "boolean" | "null"; raw: string }
  | { kind: "array"; items: JsonNode[] }
  | { kind: "object"; entries: { key: string; value: JsonNode }[] };

export type JsonDoc = {
  root: JsonNode;
  /** Object keys in all, the repeated ones included. */
  keys: number;
  /** Nesting of arrays and objects; 0 for a lone scalar. */
  depth: number;
  /** The keys written more than once in one object, each named once. */
  duplicates: string[];
};

const INDENTS = { "2": "  ", "4": "    ", tab: "\t", min: "" } as const;
export type Indent = keyof typeof INDENTS;

/** Past this many characters, an indented text would only freeze the tab. */
export const MAX_OUTPUT = 20_000_000;

/** Where the string opened at `start` closes: the first quote not escaped. */
function stringEnd(text: string, start: number): number {
  for (let end = text.indexOf('"', start + 1); ; end = text.indexOf('"', end + 1)) {
    let slashes = 0;
    while (text[end - 1 - slashes] === "\\") slashes++;
    if (slashes % 2 === 0) return end;
  }
}

/** The tree of a text JSON.parse accepts: check it first, nothing is validated here. */
export function readJson(text: string): JsonDoc {
  type Open = { node: JsonNode & { kind: "array" | "object" }; key?: string; seen: Set<string> };
  const open: Open[] = [];
  const duplicates = new Set<string>();
  const scalar = /[^\s,:[\]{}]+/y;
  let root: JsonNode | undefined;
  let keys = 0;
  let depth = 0;

  const add = (value: JsonNode) => {
    const parent = open.at(-1);
    if (!parent) root = value;
    else if (parent.node.kind === "array") parent.node.items.push(value);
    else {
      parent.node.entries.push({ key: parent.key!, value });
      parent.key = undefined;
    }
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c === "[" || c === "{") {
      const node: Open["node"] =
        c === "[" ? { kind: "array", items: [] } : { kind: "object", entries: [] };
      add(node);
      open.push({ node, seen: new Set() });
      depth = Math.max(depth, open.length);
    } else if (c === "]" || c === "}") {
      open.pop();
    } else if (c === '"') {
      const end = stringEnd(text, i);
      const raw = text.slice(i, end + 1);
      const parent = open.at(-1);
      if (parent?.node.kind === "object" && parent.key === undefined) {
        const key = JSON.parse(raw) as string;
        if (parent.seen.has(key)) duplicates.add(key);
        parent.seen.add(key);
        parent.key = key;
        keys++;
      } else {
        // An escape is written back in its shortest form, as JSON.stringify does.
        const short = raw.includes("\\") ? JSON.stringify(JSON.parse(raw)) : raw;
        add({ kind: "string", raw: short });
      }
      i = end;
    } else if (!/[\s,:]/.test(c)) {
      scalar.lastIndex = i;
      const raw = scalar.exec(text)![0];
      const kind = raw === "null" ? "null" : /^[tf]/.test(raw) ? "boolean" : "number";
      add({ kind, raw });
      i += raw.length - 1;
    }
  }
  return { root: root!, keys, depth, duplicates: [...duplicates] };
}

const byKey = (a: { key: string }, b: { key: string }) =>
  a.key < b.key ? -1 : a.key > b.key ? 1 : 0;

/**
 * The tree written back with the indentation, its keys sorted at every depth
 * or not (arrays keep their order, repeated keys theirs). Fails when the
 * indentation of a deep nesting would make the text too large.
 */
export function renderJson(root: JsonNode, indent: Indent, sort = false): Result<string> {
  const unit = INDENTS[indent];
  const min = indent === "min";
  const colon = min ? ":" : ": ";
  const out: string[] = [];
  let size = 0;
  const write = (s: string) => {
    out.push(s);
    size += s.length;
  };
  const breaks = ["\n"];
  const newline = (depth: number) => {
    if (min) return;
    while (breaks.length <= depth) breaks.push(breaks.at(-1) + unit);
    write(breaks[depth]!);
  };

  // `at`: the next child of each open array or object to write.
  const open: { values: JsonNode[]; keys: string[] | null; at: number }[] = [];
  const start = (node: JsonNode) => {
    if (node.kind === "array") {
      if (node.items.length === 0) return write("[]");
      write("[");
      open.push({ values: node.items, keys: null, at: 0 });
    } else if (node.kind === "object") {
      if (node.entries.length === 0) return write("{}");
      write("{");
      const entries = sort ? [...node.entries].sort(byKey) : node.entries;
      open.push({ values: entries.map((e) => e.value), keys: entries.map((e) => e.key), at: 0 });
    } else write(node.raw);
  };

  start(root);
  for (let top = open.at(-1); top; top = open.at(-1)) {
    if (!min && size > MAX_OUTPUT) {
      return fail("Too large to show once indented: use Minify");
    }
    const i = top.at++;
    if (i === top.values.length) {
      open.pop();
      newline(open.length);
      write(top.keys ? "}" : "]");
      continue;
    }
    if (i > 0) write(",");
    newline(open.length);
    if (top.keys) write(JSON.stringify(top.keys[i]) + colon);
    start(top.values[i]!);
  }
  return ok(out.join(""));
}

/** The repeated keys as one line for a warning: `"a", "b" and 3 more`. */
export function describeDuplicates(duplicates: readonly string[]): string {
  const named = duplicates.slice(0, 5).map((k) => JSON.stringify(k));
  const more = duplicates.length - named.length;
  return named.join(", ") + (more > 0 ? ` and ${more} more` : "");
}
