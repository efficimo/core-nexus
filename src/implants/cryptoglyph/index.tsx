import { Button, Field, Textarea, ToggleGroup } from "@core-nexus/ds";
import { type ReactElement, useMemo, useState } from "react";
import { CodeTool, Columns, OutputPane } from "../code-kit/CodeTool";
import { errorOf } from "../code-kit/result";
import { CODEC_HINT, CODEC_LABEL, CODECS, type Codec, decode, encode } from "./core";

type Direction = "encode" | "decode";

const DIRECTIONS: readonly { value: Direction; label: string }[] = [
  { value: "encode", label: "Encode" },
  { value: "decode", label: "Decode" },
];

/** Base64 & URL implant: encodes and decodes as you type, over UTF-8. */
export default function EncodeTool({
  initial = "",
  initialCodec = "base64",
  initialDirection = "encode",
}: {
  initial?: string;
  initialCodec?: Codec;
  initialDirection?: Direction;
}): ReactElement {
  const [text, setText] = useState(initial);
  const [codec, setCodec] = useState<Codec>(initialCodec);
  const [direction, setDirection] = useState<Direction>(initialDirection);

  const result = useMemo(
    () => (text ? (direction === "encode" ? encode(text, codec) : decode(text, codec)) : null),
    [text, codec, direction],
  );
  const output = result?.ok ? result.value : "";

  return (
    <CodeTool
      title="Cryptoglyph · Base64 & URL"
      intro="Encode and decode Base64, base64url and percent-encoding, over UTF-8."
      status={result && !result.ok ? "error" : undefined}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleGroup
            label="Direction"
            value={direction}
            onChange={setDirection}
            options={DIRECTIONS}
          />
          <ToggleGroup
            label="Encoding"
            value={codec}
            onChange={setCodec}
            options={CODECS.map((c) => ({ value: c, label: CODEC_LABEL[c] }))}
          />
        </div>
        <p className="text-[16px] leading-snug">{CODEC_HINT[codec]}</p>
      </div>
      <Columns>
        <Field label={direction === "encode" ? "Text" : "Encoded"} error={errorOf(result)}>
          <Textarea
            mono
            resize="vertical"
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={direction === "encode" ? "Text to encode" : "Text to decode"}
          />
        </Field>
        <OutputPane
          label={direction === "encode" ? "Encoded" : "Text"}
          value={output}
          rows={12}
          placeholder="Result"
          actions={
            <Button
              size="sm"
              disabled={!output}
              title="Put the result in the input and switch the direction"
              onClick={() => {
                setText(output);
                setDirection(direction === "encode" ? "decode" : "encode");
              }}
            >
              Swap
            </Button>
          }
        />
      </Columns>
    </CodeTool>
  );
}
