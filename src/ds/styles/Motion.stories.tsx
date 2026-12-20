import type { Meta, StoryObj } from "@storybook/react-vite";
import { type CSSProperties, Fragment, useEffect, useRef, useState } from "react";
import { Button } from "../components/Button";
import { Crt } from "../components/Crt";
import { Panel } from "../components/Panel";
import { SectionTitle } from "../components/SectionTitle";
import {
  GLITCH_ENCODES,
  GLITCH_TIMINGS,
  type GlitchEncode,
  type GlitchOptions,
  type GlitchTiming,
  type TextEffect,
  TypeText,
} from "../components/TypeText";
import { ditherTransition, flash } from "./motion";

const meta = {
  title: "9 Motion",
  parameters: {
    docs: {
      description: {
        component:
          "1 tick = 50 ms (`--tick`). Durations in whole ticks, hard steps, moves in whole `--px`, opacity 0 or 1 (the in-betweens go through the 25 / 50 / 75 dithers). Under reduced motion every change is instant; only the feedback of an action stays, as a plain inversion. The action wave is set per component by a `wave` prop: `true` (default, 14 ticks), a length in ticks, or `false` for none.",
      },
    },
  },
} satisfies Meta;

export default meta;

/* ── 1. Dither fade ──────────────────────────────────────────────────── */

type FadeArgs = { ticks: number };

const PAGES: [{ title: string; body: string }, ...{ title: string; body: string }[]] = [
  { title: "Architects", body: "Ferrus · Vulkan · Corax" },
  { title: "Sparks", body: "No Spark registered." },
  { title: "Sigils", body: "Common · Rare · Epic · Legendary" },
];

function FadeDemo({ ticks }: FadeArgs) {
  const [i, setI] = useState(0);
  useEffect(() => {
    document.documentElement.style.setProperty("--fade-ticks", String(ticks));
    return () => {
      document.documentElement.style.removeProperty("--fade-ticks");
    };
  }, [ticks]);
  const page = PAGES[i % PAGES.length] ?? PAGES[0];
  return (
    <div className="flex flex-col gap-6 items-start">
      <Button variant="primary" onClick={() => ditherTransition(() => setI((n) => n + 1))}>
        Next page
      </Button>
      {/* The faded part carries the same transition name as the app content. */}
      <div className="w-[520px] [view-transition-name:main]">
        <Panel title={page.title}>
          <p className="text-[18px]">{page.body}</p>
        </Panel>
      </div>
    </div>
  );
}

/** Between pages: the leaving page dithers out to the background, the new one dithers in. */
export const DitherFade: StoryObj<FadeArgs> = {
  name: "Dither fade",
  args: { ticks: 8 },
  argTypes: {
    ticks: {
      control: { type: "range", min: 2, max: 40, step: 2 },
      description: "Total length in ticks, half out, half in",
    },
  },
  render: (args) => <FadeDemo {...args} />,
};

/* ── 2. Cathode-ray switch-on ────────────────────────────────────────── */

type CrtArgs = { ticks: number; steps: number };

function CrtDemo({ ticks, steps }: CrtArgs) {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex flex-col gap-6 items-start">
      <Button variant="primary" onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Open"}
      </Button>
      <div className="w-[520px] h-56">
        <CrtPanel open={open} ticks={ticks} steps={steps} />
      </div>
    </div>
  );
}

function CrtPanel({ open, ticks, steps }: CrtArgs & { open: boolean }) {
  return (
    <Crt open={open} ticks={ticks} steps={steps}>
      <Panel title="Identification" variant="accent">
        <p className="text-[18px]">The World is Code. The Warp is Debug.</p>
      </Panel>
    </Crt>
  );
}

/** Opening and closing of a panel or a modal: a line, then the frame opens in notches. */
export const CathodeRay: StoryObj<CrtArgs> = {
  name: "Cathode-ray switch-on",
  args: { ticks: 4, steps: 4 },
  argTypes: {
    ticks: { control: { type: "range", min: 1, max: 40, step: 1 }, description: "Length in ticks" },
    steps: {
      control: { type: "range", min: 1, max: 8, step: 1 },
      description: "Notches after the first line",
    },
  },
  render: (args) => <CrtDemo {...args} />,
};

/* ── 3. Hatch wave (action feedback) ──────────────────────────────────────────────── */

type FlashArgs = { ticks: number };

function FlashDemo({ ticks }: FlashArgs) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="flex flex-col gap-6 items-start">
      <div className="flex gap-4">
        <Button variant="primary">Compile</Button>
        <Button>Secondary</Button>
        <Button variant="go" onClick={() => flash(ref.current, ticks)}>
          Validate
        </Button>
      </div>
      <div ref={ref} className="pframe px-5 py-4 text-[18px] w-[520px]">
        Validated: a diagonal wave sweeps this frame in {ticks} ticks.
      </div>
    </div>
  );
}

/**
 * Feedback of an action: a diagonal front sweeps the element, pixel art on
 * the --px grid (25 / 50 / 75 dither, lit core, hatch, dithered tail), and
 * inverts what it covers. Every Button on click (`wave`: 14 ticks by default,
 * a length in ticks, `false` for none); Validate sends it across the frame.
 * Under reduced motion, a plain inversion flash.
 */
export const InversionFlash: StoryObj<FlashArgs> = {
  name: "Hatch wave",
  args: { ticks: 14 },
  argTypes: {
    ticks: {
      control: { type: "range", min: 4, max: 40, step: 1 },
      description: "Length of the sweep in ticks (50 ms each): more, slower",
    },
  },
  render: (args) => <FlashDemo {...args} />,
};

/* ── 4. Scrolling hatch ──────────────────────────────────────────────── */

type BusyArgs = { busy: boolean; ticks: number; direction: "forward" | "backward" };

/** "In progress": the hatch moves one --px every 3 ticks, whatever the hatch type in the toolbar. */
export const ScrollingHatch: StoryObj<BusyArgs> = {
  name: "Scrolling hatch",
  args: { busy: true, ticks: 3, direction: "forward" },
  argTypes: {
    ticks: {
      control: { type: "range", min: 1, max: 10, step: 1 },
      description: "Ticks per one --px step (3 = 150 ms, the default)",
    },
    direction: { control: "inline-radio", options: ["forward", "backward"] },
  },
  render: ({ busy, ticks, direction }) => (
    <div
      className="flex flex-col gap-8 items-start"
      style={
        {
          "--hatch-ticks": ticks,
          "--hatch-dir": direction === "forward" ? 1 : -1,
        } as CSSProperties
      }
    >
      <div className="flex gap-8 items-start">
        <div className={`pframe w-[520px] h-24 ${busy ? "busy" : ""}`} />
        <div className={`pframe w-24 h-64 ${busy ? "busy" : ""}`} />
      </div>
      <div className="flex gap-4">
        <Button variant="primary" busy={busy}>
          Compiling
        </Button>
        <Button busy={busy}>Syncing</Button>
      </div>
      <Panel title="Synchronization" busy={busy} className="w-[520px]">
        <p className="text-[18px]">Pulling the vault…</p>
      </Panel>
    </div>
  ),
};

/* ── 5. Typography ───────────────────────────────────────────────────── */

type TypeArgs = {
  text: string;
  effect: TextEffect;
  speed: number;
  encode: GlitchEncode;
  timing: GlitchTiming;
  preserve: string;
  seed?: number;
  lines?: number;
  loop: boolean;
};

function glitchOf({ encode, timing, preserve, seed, lines, loop }: TypeArgs): GlitchOptions {
  const words = preserve.split(/[\s,]+/).filter(Boolean);
  return { encode, timing, preserve: words, seed, lines, loop };
}

function TypeDemo(args: TypeArgs) {
  const { text, effect, speed } = args;
  const glitch = glitchOf(args);
  // Replays the animation when a control changes.
  const key = JSON.stringify(args);
  return (
    <div key={key} className="flex flex-col gap-8 w-[560px]">
      <SectionTitle effect={effect} glitch={glitch}>
        {text}
      </SectionTitle>
      <Panel title={text} effect={effect} glitch={glitch} variant="accent">
        <p className="text-[18px]">Accent header: the caret inverts on paper too.</p>
      </Panel>
      <p className="text-[24px]">
        <TypeText {...glitch} text={text} effect={effect} speed={speed} />
      </p>
    </div>
  );
}

/**
 * One entry point for text effects: `typewriter` types, `glitch` compiles the
 * text into pseudo-code (glitchspeak) that decodes back. Screen readers get
 * the plain text at once; under reduced motion it is shown at once, plain.
 */
export const Typography: StoryObj<TypeArgs> = {
  args: {
    text: "Access terminal",
    effect: "glitch",
    speed: 2,
    encode: "subtle",
    timing: "human",
    preserve: "Nexus",
    seed: undefined,
    lines: undefined,
    loop: false,
  },
  argTypes: {
    effect: { control: "inline-radio", options: ["none", "typewriter", "glitch"] },
    speed: {
      control: { type: "range", min: 1, max: 6, step: 1 },
      description: "Typewriter: characters per tick",
      if: { arg: "effect", eq: "typewriter" },
    },
    encode: {
      control: "inline-radio",
      options: GLITCH_ENCODES,
      description: "Glitch intensity",
      if: { arg: "effect", eq: "glitch" },
    },
    timing: {
      control: "inline-radio",
      options: GLITCH_TIMINGS,
      description: "Glitch rhythm",
      if: { arg: "effect", eq: "glitch" },
    },
    preserve: {
      control: "text",
      description: "Words never leeted (comma or space separated)",
      if: { arg: "effect", eq: "glitch" },
    },
    seed: {
      control: { type: "number", min: 0, step: 1 },
      description: "Unset: a hash of the text",
      if: { arg: "effect", eq: "glitch" },
    },
    lines: {
      control: { type: "number", min: 1, max: 6, step: 1 },
      if: { arg: "effect", eq: "glitch" },
    },
    loop: { control: "boolean", if: { arg: "effect", eq: "glitch" } },
  },
  render: (args) => <TypeDemo {...args} />,
};

const SHORT = "The core is awake";
const PARAGRAPH =
  "When the systems crack, Bugs pour out of the digital faults of Nexus Prime. The Pixel Architects hold the Zero Line: the world is code, the Warp is debug.";

/** The five intensities, on a short sentence and on a paragraph (same seed, looping). */
export const GlitchLevels: StoryObj = {
  name: "Glitch levels",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid grid-cols-[120px_260px_1fr] gap-x-8 gap-y-6 max-w-[1100px] items-start">
      {GLITCH_ENCODES.map((encode) => (
        <Fragment key={encode}>
          <span className="plabel-sm pt-1">{encode}</span>
          <span className="text-[22px] leading-tight">
            <TypeText text={SHORT} effect="glitch" encode={encode} timing="steady" seed={7} loop />
          </span>
          <span className="text-[18px] leading-snug">
            <TypeText
              text={PARAGRAPH}
              effect="glitch"
              encode={encode}
              timing="nervous"
              preserve={["Nexus", "Prime", "Bugs"]}
              seed={7}
              loop
            />
          </span>
        </Fragment>
      ))}
    </div>
  ),
};
