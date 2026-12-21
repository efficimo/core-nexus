import { Field, Ledger, Tag, Textarea } from "@core-nexus/ds";
import { type ReactElement, useEffect, useMemo, useState } from "react";
import { CodeTool, CopyButton, Pane } from "../code-kit/CodeTool";
import { decodeJwt, humanDuration, timeClaims, type Validity, validity } from "./core";

function ValidityTag({ v }: { v: Validity }): ReactElement {
  switch (v.state) {
    case "valid":
      return <Tag status="ok">Current, expires in {humanDuration(v.expiresIn ?? 0)}</Tag>;
    case "expired":
      return <Tag status="error">Expired {humanDuration(v.since)} ago</Tag>;
    case "not-yet":
      return <Tag status="warn">Not valid for {humanDuration(v.in)}</Tag>;
    case "no-exp":
      return <Tag variant="outline">No expiry (exp)</Tag>;
  }
}

/**
 * JWT implant: decodes the header and the payload of a token and reads its
 * time claims. It never verifies the signature, and says so: a token that
 * decodes is not a token to trust.
 */
export default function JwtTool({ initial = "" }: { initial?: string }): ReactElement {
  const [token, setToken] = useState(initial);
  // The clock of the validity line, refreshed every second.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const result = useMemo(() => (token.trim() ? decodeJwt(token) : null), [token]);
  const jwt = result?.ok ? result.value : null;
  const header = jwt ? JSON.stringify(jwt.header, null, 2) : "";
  const payload = jwt ? JSON.stringify(jwt.payload, null, 2) : "";
  const times = jwt ? timeClaims(jwt.payload) : [];

  return (
    <CodeTool
      title="Exegete · JWT decoder"
      intro="Read the header, the payload and the dates of a JSON Web Token."
      status={result ? (result.ok ? "warn" : "error") : undefined}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="warning">Signature not verified</Tag>
        <span className="text-[16px] leading-snug">
          Decoding proves nothing about who issued the token: checking it needs the issuer's key.
        </span>
      </div>
      <Field label="Token" error={result && !result.ok ? result.error : undefined}>
        <Textarea
          spellCheck={false}
          resize="vertical"
          rows={5}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="eyJhbGciOi… (a leading “Bearer ” is dropped)"
          className="[&_textarea]:break-all"
        />
      </Field>
      {jwt && (
        <>
          <div className="flex flex-wrap gap-2">
            <ValidityTag v={validity(jwt.payload, now)} />
            {typeof jwt.header.alg === "string" && (
              <Tag variant="outline">alg {jwt.header.alg}</Tag>
            )}
            {jwt.header.alg === "none" && <Tag tone="error">Unsigned token (alg none)</Tag>}
          </div>
          <div className="grid gap-4 @[48rem]:grid-cols-2">
            <Pane label="Header" actions={<CopyButton text={header} />}>
              <Textarea mono readOnly resize="vertical" rows={8} value={header} />
            </Pane>
            <Pane label="Payload" actions={<CopyButton text={payload} />}>
              <Textarea mono readOnly resize="vertical" rows={8} value={payload} />
            </Pane>
          </div>
          {times.length > 0 && (
            <Ledger
              entries={times.map((t) => ({
                key: t.claim,
                label: `${t.label} (${t.claim})`,
                value: Number.isNaN(t.date.getTime()) ? "Out of range" : t.date.toISOString(),
              }))}
            />
          )}
          <Field label="Signature (base64url, not checked)">
            <Textarea
              readOnly
              rows={2}
              value={jwt.signature || "(empty)"}
              className="[&_textarea]:break-all"
            />
          </Field>
        </>
      )}
    </CodeTool>
  );
}
