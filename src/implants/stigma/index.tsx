import { Button, Field, Input, Tag, Textarea, ToggleGroup } from "@core-nexus/ds";
import { type ReactElement, useEffect, useMemo, useRef, useState } from "react";
import { errorMessage } from "../../utils/errorMessage";
import { CodeTool, ValueList } from "../code-kit/CodeTool";
import { hexToBytes } from "../code-kit/hex";
import {
  ALGORITHMS,
  type Algorithm,
  digestAll,
  type Encoding,
  encodeDigest,
  matchDigest,
} from "./core";

const ENCODING_OPTIONS: readonly { value: Encoding; label: string }[] = [
  { value: "hex", label: "Hex lower" },
  { value: "HEX", label: "Hex upper" },
  { value: "base64", label: "Base64" },
];

type Source = { kind: "text" } | { kind: "file"; name: string; bytes: Uint8Array };

/**
 * Hash implant: SHA digests of a text or a file by WebCrypto, and a check
 * against an expected checksum. A file is read in the tab, never uploaded.
 */
export default function HashTool({ initial = "" }: { initial?: string }): ReactElement {
  const [text, setText] = useState(initial);
  const [source, setSource] = useState<Source>({ kind: "text" });
  const [encoding, setEncoding] = useState<Encoding>("hex");
  const [expected, setExpected] = useState("");
  // Digests of a source: hidden once another one is chosen, never shown under its name.
  const [digests, setDigests] = useState<{
    source: Source;
    hex: Record<Algorithm, string>;
  } | null>(null);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  // The last file asked for: a slower one read before it is dropped.
  const asked = useRef<File | null>(null);

  const input = source.kind === "file" ? source.bytes : text;
  useEffect(() => {
    let live = true;
    digestAll(input, "hex").then(
      (d) => {
        if (!live) return;
        setDigests({ source, hex: d });
        setError("");
      },
      (e) => {
        if (live) setError(errorMessage(e));
      },
    );
    return () => {
      live = false;
    };
  }, [input, source]);
  const hex = digests?.source === source ? digests.hex : null;

  const openFile = async (f: File) => {
    asked.current = f;
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (asked.current === f) setSource({ kind: "file", name: f.name, bytes });
    } catch (e) {
      if (asked.current === f) setError(`${f.name} could not be read: ${errorMessage(e)}`);
    }
  };

  const shown = useMemo(() => {
    if (!hex) return null;
    return ALGORITHMS.map((a) => ({ a, value: encodeDigest(hexToBytes(hex[a]), encoding) }));
  }, [hex, encoding]);
  const match = hex && expected.trim() ? matchDigest(expected, hex) : null;

  return (
    <CodeTool
      title="Stigma · SHA hashes"
      intro="SHA-1, SHA-256, SHA-384 and SHA-512 of a text or a file, by WebCrypto."
      status={error ? "error" : expected.trim() && hex ? (match ? "ok" : "warn") : undefined}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" onClick={() => file.current?.click()}>
          Hash a file…
        </Button>
        <input
          ref={file}
          type="file"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) openFile(f);
          }}
        />
        {source.kind === "file" && (
          <>
            <Tag variant="outline">
              {source.name} · {source.bytes.length} bytes
            </Tag>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                asked.current = null;
                setSource({ kind: "text" });
              }}
            >
              Back to text
            </Button>
          </>
        )}
        <ToggleGroup
          label="Output encoding"
          value={encoding}
          onChange={setEncoding}
          options={ENCODING_OPTIONS}
        />
      </div>
      {error && <Tag status="error">{error}</Tag>}
      {source.kind === "text" && (
        <Field label="Text (hashed as UTF-8)">
          <Textarea
            mono
            resize="vertical"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Text to hash; empty hashes the empty string"
          />
        </Field>
      )}
      {shown && (
        <ValueList
          rows={shown.map(({ a, value }) => ({
            key: a,
            value,
            label: (
              <>
                {a}
                {a === "SHA-1" && <Tag variant="outline">legacy</Tag>}
                {match === a && <Tag status="ok">match</Tag>}
              </>
            ),
          }))}
        />
      )}
      <Field label="Expected checksum (optional)">
        <Input
          value={expected}
          onChange={(e) => setExpected(e.target.value)}
          spellCheck={false}
          placeholder="Paste a published hash to compare, hex or Base64"
        />
      </Field>
      {expected.trim() && hex && (
        <p className="text-[18px]">
          {match ? (
            <Tag status="ok">Matches the {match} digest</Tag>
          ) : (
            <Tag status="warn">Matches none of the digests</Tag>
          )}
        </p>
      )}
      <p className="text-[16px] leading-snug">
        SHA-1 is broken for signatures: keep it for checksums and git. WebCrypto offers no MD5.
      </p>
    </CodeTool>
  );
}
