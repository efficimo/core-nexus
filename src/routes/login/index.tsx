import { DuckLoader } from "@core-nexus/components/brand/DuckLoader";
import { PixelDuck } from "@core-nexus/components/brand/PixelDuck";
import { TopBar } from "@core-nexus/components/layout/TopBar";
import {
  Button,
  Field,
  Frame,
  Input,
  Log,
  type LogLine,
  SectionTitle,
  StatusDot,
  Tag,
} from "@core-nexus/ds";
import { unlockPayfit } from "@core-nexus/integrations/payfit";
import { unlockYouTrack } from "@core-nexus/integrations/youtrack";
import { type UserEntry, unlockKeyPair } from "@core-nexus/user-vault";
import { LocalStorage } from "@efficimo/storage";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { z } from "zod";

const userEntrySchema = z.object({
  kid: z.string(),
  publicKey: z.record(z.string(), z.unknown()),
  salt: z.string(),
  iv: z.string(),
  encryptedPrivateKey: z.string(),
  wrappedMasterKey: z.string(),
});
const usersSchema = z.record(z.string(), userEntrySchema);

async function fetchLoginData(): Promise<{
  users: Record<string, UserEntry>;
}> {
  const base = `${import.meta.env.BASE_URL}data`;
  const usersRes = await fetch(`${base}/users.json`);
  if (!usersRes.ok) throw new Error("Failed to fetch users.json");
  const users = usersSchema.parse(await usersRes.json()) as Record<string, UserEntry>;
  return { users };
}

const LOGIN_TAGS = [{ label: "Portail d'Authentification" }];

export const Route = createFileRoute("/login/")({
  loader: fetchLoginData,
  component: Login,
});

function useClock(): string {
  const [time, setTime] = useState(() => new Date().toLocaleTimeString("en-GB"));
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      setTime(new Date().toLocaleTimeString("en-GB"));
      id = setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    id = setTimeout(tick, 1000 - (Date.now() % 1000));
    return () => clearTimeout(id);
  }, []);
  return time;
}

const BOOT: LogLine[] = [
  { id: "init", text: `INIT Core Nexus v${__APP_VERSION__}`, tone: "dim" },
  { id: "verif", text: "VERIFY Cryptographic integrity ... OK", tone: "dim" },
  { id: "load", text: "LOADING Authentication layer OK", tone: "dim" },
  { id: "ready", text: "// Node ∞ — terminal ready, awaiting input…" },
];

function Login() {
  const { users } = Route.useLoaderData();
  const navigate = useNavigate();

  const clock = useClock();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [scanning, setScanning] = useState(false);
  const [success, setSuccess] = useState(false);
  // Error counter: each failure replays the fields' shake.
  const [errors, setErrors] = useState(0);
  const [log, setLog] = useState<LogLine[]>(BOOT);

  useEffect(() => {
    if (LocalStorage.get("#core-nexus/data-key")) {
      navigate({ to: "/" });
    }
  }, [navigate]);

  const fail = (message: string) => {
    setErrors((n) => n + 1);
    setLog((l) => [
      ...l,
      { id: `err-${l.length}`, text: ` ✕ ACCESS DENIED — ${message} `, tone: "inv" },
    ]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (scanning) return;
    setScanning(true);
    setLog((l) => [
      ...l,
      { id: `cmd-${l.length}`, text: `> authenticate --architect ${email}` },
      { id: `chk-${l.length}`, text: "  · key derivation and decryption ...", tone: "dim" },
    ]);

    await new Promise((r) => setTimeout(r, 1450));
    setScanning(false);

    try {
      const userEntry = users[email];
      if (!userEntry) {
        fail("unknown email");
        return;
      }

      const pair = await unlockKeyPair(userEntry as UserEntry, password);
      const vault = await pair.unwrapKey(userEntry.wrappedMasterKey);
      // The YouTrack and worker connections' keys, opened by the same RSA key;
      // a failure there never blocks the sign-in (Directives and Cycles offer
      // to reconnect).
      await unlockYouTrack(userEntry.kid, pair).catch(() => undefined);
      await unlockPayfit(userEntry.kid, pair).catch(() => undefined);
      LocalStorage.set("#core-nexus/user-email", email);
      LocalStorage.set("#core-nexus/data-key", await vault.export());

      setSuccess(true);
      setLog((l) => [
        ...l,
        {
          id: "ok",
          text: ` ACCESS GRANTED — WELCOME, ${email.toUpperCase()} `,
          tone: "inv",
          wave: true,
        },
        { id: "next", text: "  · loading terminal…", tone: "dim" },
      ]);
      setTimeout(() => navigate({ to: "/" }), 1200);
    } catch {
      fail("incorrect password");
    }
  };

  const loginRight = (
    <div className="flex items-center gap-4">
      <StatusDot status="ok" />
      <span className="font-display text-[12px] tabular-nums">{clock}</span>
    </div>
  );

  return (
    <div className="grid [grid-template-rows:var(--topbar-h)_1fr] h-screen">
      <TopBar tags={LOGIN_TAGS} right={loginRight} />

      <main className="pscroll px-6 py-10">
        <div className="mx-auto max-w-[720px] min-[960px]:max-w-[1120px] flex flex-col gap-8">
          <div className="flex items-center gap-8">
            {/* The duck assembles itself during verification: the loader's
                "boot" variant. */}
            <Frame className="p-6 shrink-0">
              {scanning ? (
                <DuckLoader scale={2} label="Verification in progress…" />
              ) : (
                <PixelDuck scale={2} label="Core Nexus" className="block" />
              )}
            </Frame>
            <div className="flex flex-col gap-4">
              <h1 className="font-display font-bold text-[40px] leading-none uppercase">
                Core Nexus
              </h1>
              <p className="text-[20px] leading-tight">Distributed command system</p>
              <div className="flex gap-2 flex-wrap">
                <Tag>Clearance: Architect</Tag>
                <Tag variant="outline">AES-256-GCM</Tag>
              </div>
            </div>
          </div>

          <SectionTitle>Access terminal</SectionTitle>

          {/* Wide: the form and the log side by side, one row. The form sets the
              row height; the log fills its column and scrolls inside it, so
              its lines never move the form. Narrow: stacked, the log at a
              fixed height. Reading and tab order: the form, then the log. */}
          <div className="grid gap-8 min-[960px]:grid-cols-2">
            <Frame as="form" className="p-8 flex flex-col gap-7" onSubmit={handleSubmit}>
              <div>
                <h2 className="font-display font-bold text-[18px] uppercase">Identification</h2>
                <p className="mt-2 text-[18px] opacity-80">
                  Enter your Architect credentials to compile the session.
                </p>
              </div>

              <Field label="Architect email" htmlFor="field-email">
                <Input
                  id="field-email"
                  type="email"
                  placeholder="architect@nexus-prime.net"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  invalid={errors > 0}
                  shakeKey={errors}
                  required
                />
              </Field>

              <Field label="Password" htmlFor="field-pw">
                <Input
                  id="field-pw"
                  type="password"
                  revealable
                  placeholder="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  invalid={errors > 0}
                  shakeKey={errors}
                  required
                />
              </Field>

              <div className="flex items-center justify-between gap-4 flex-wrap">
                <Button type="submit" busy={scanning} disabled={success}>
                  {scanning ? "Verifying…" : "Authenticate"}
                </Button>
                <Button variant="ghost" onClick={() => alert("Contact: on-duty Master Patternist")}>
                  Lost key?
                </Button>
              </div>
            </Frame>

            <div className="relative h-60 min-[960px]:h-auto">
              <Log lines={log} className="absolute inset-0 min-h-0" />
            </div>
          </div>

          <p className="font-display text-[10px] tracking-ultra uppercase text-center">
            Core Nexus — Adeptus Architectus Digitalis — Node ∞
          </p>
        </div>
      </main>
    </div>
  );
}
