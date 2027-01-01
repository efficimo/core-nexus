import { DuckLoader } from "@core-nexus/components/brand/DuckLoader";
import { PixelDuck } from "@core-nexus/components/brand/PixelDuck";
import { LinkButton } from "@core-nexus/components/layout/LinkButton";
import { SQUADS_URL } from "@core-nexus/components/layout/nav";
import { TopBar } from "@core-nexus/components/layout/TopBar";
import { isSignedIn, signIn, signOut } from "@core-nexus/data/session";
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
import { userIdOf } from "@core-nexus/integrations/session";
import { unlockYouTrack } from "@core-nexus/integrations/youtrack";
import { type RSAKeyPair, type UserEntry, unlockKeyPair } from "@core-nexus/user-vault";
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { z } from "zod";
import { returnPath } from "../-returnTo";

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

const LOGIN_TAGS = [{ label: "Authentication portal" }];

export const Route = createFileRoute("/login/")({
  // The page that asked for the sign-in; anything but a path of the app is dropped.
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const back = returnPath(search.redirect);
    return back ? { redirect: back } : {};
  },
  beforeLoad: async () => {
    if (await isSignedIn()) throw redirect({ to: "/", replace: true });
  },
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
  const { redirect: back } = Route.useSearch();
  const router = useRouter();

  const clock = useClock();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [scanning, setScanning] = useState(false);
  const [success, setSuccess] = useState(false);
  // Error counter: each failure replays the fields' shake.
  const [errors, setErrors] = useState(0);
  const [log, setLog] = useState<LogLine[]>(BOOT);

  /** The page asked for, or the dashboard; the sign-in leaves the history. */
  const enter = () => {
    const url = new URL(back ?? "/", window.location.origin);
    void router.navigate({
      to: url.pathname,
      search: router.options.parseSearch(url.search),
      hash: url.hash.slice(1),
      replace: true,
    });
  };

  const logError = (text: string) =>
    setLog((l) => [...l, { id: `err-${l.length}`, text: ` ✕ ${text} `, tone: "inv" }]);
  /** The credentials are wrong: the fields say so too. */
  const deny = (message: string) => {
    setErrors((n) => n + 1);
    logError(`ACCESS DENIED — ${message}`);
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
        deny("unknown email");
        return;
      }

      let pair: RSAKeyPair;
      try {
        pair = await unlockKeyPair(userEntry as UserEntry, password);
      } catch (e) {
        // What WebCrypto throws when the password does not decrypt the private key.
        if (!(e instanceof DOMException && e.name === "OperationError")) throw e;
        deny("incorrect password");
        return;
      }
      const vault = await pair.unwrapKey(userEntry.wrappedMasterKey);
      const userId = await userIdOf(userEntry.publicKey);
      try {
        await signIn(email, vault);
      } catch {
        signOut();
        logError("SIGN-IN FAILED — the browser refused to store the session (storage full or off)");
        return;
      }
      // The YouTrack and worker connections' keys, opened by the same RSA key;
      // a failure there never blocks the sign-in (Directives and Cycles offer
      // to sign in again).
      await unlockYouTrack(userId, pair).catch(() => undefined);
      await unlockPayfit(userId, pair).catch(() => undefined);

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
      setTimeout(enter, 1200);
    } catch (e) {
      // WebCrypto's errors often carry a name and no message.
      logError(`SIGN-IN FAILED — ${e instanceof Error ? e.message || e.name : String(e)}`);
    }
  };

  const loginRight = (
    <div className="flex items-center gap-4">
      <LinkButton href={SQUADS_URL}>Team</LinkButton>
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
