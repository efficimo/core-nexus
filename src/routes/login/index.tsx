import { TopBar } from "@core-nexus/components/layout/TopBar";
import {
  Button,
  DuckLoader,
  Field,
  Frame,
  Input,
  Log,
  type LogLine,
  PixelDuck,
  ProgressBar,
  SectionTitle,
  StatusDot,
  Tag,
} from "@core-nexus/ds";
import { getVaultFromEntry, type UserEntry } from "@core-nexus/user-vault";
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

function calcStrength(val: string): number {
  if (!val) return 0;
  return Math.min(
    (val.length > 6 ? 1 : 0) +
      (val.length > 10 ? 1 : 0) +
      (/[A-Z]/.test(val) ? 1 : 0) +
      (/[0-9!@#$%^&*]/.test(val) ? 1 : 0),
    4,
  );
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

      const vault = await getVaultFromEntry(userEntry as UserEntry, password);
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

  const strength = calcStrength(password);

  const loginRight = (
    <div className="flex items-center gap-4">
      <StatusDot status="connected" />
      <span className="font-display text-[12px] tabular-nums">{clock}</span>
    </div>
  );

  return (
    <div className="grid [grid-template-rows:var(--topbar-h)_1fr] h-screen">
      <TopBar tags={LOGIN_TAGS} right={loginRight} />

      <main className="pscroll px-6 py-10">
        <div className="mx-auto max-w-[720px] flex flex-col gap-8">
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
                <Tag tone="outline">AES-256-GCM</Tag>
              </div>
            </div>
          </div>

          <SectionTitle>Access terminal</SectionTitle>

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
                error={errors}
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
                error={errors}
                required
              />
              <div className="flex items-center gap-2 text-[16px]">
                <span>Strength</span>
                <ProgressBar value={strength / 4} steps={4} label="Password strength" />
              </div>
            </Field>

            <div className="flex items-center justify-between gap-4 flex-wrap">
              <Button variant="primary" type="submit" disabled={scanning || success}>
                {scanning ? "Verifying…" : "Authenticate"}
              </Button>
              <Button variant="ghost" onClick={() => alert("Contact: on-duty Master Patternist")}>
                Lost key?
              </Button>
            </div>
          </Frame>

          <Log lines={log} />

          <p className="font-display text-[10px] tracking-ultra uppercase text-center">
            Core Nexus — Adeptus Architectus Digitalis — Node ∞
          </p>
        </div>
      </main>
    </div>
  );
}
