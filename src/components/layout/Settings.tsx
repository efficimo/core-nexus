import {
  Drawer,
  ditherTransition,
  ICONS,
  IconButton,
  PHOSPHORS,
  type Phosphor,
  PixelIcon,
  SectionTitle,
  ToggleGroup,
} from "@core-nexus/ds";
import { usePhosphor } from "@core-nexus/store/phosphor";
import { type ReactElement, useState } from "react";

const PHOSPHOR_LABELS: Record<Phosphor, string> = {
  white: "White",
  green: "Green P1",
  amber: "Amber P3",
  paper: "Paper",
};

/**
 * A phosphor in its own colours, whatever the current one: a paper dot on
 * its ink ground, framed in currentColor so a black ground shows on black.
 * The one place of the app drawn outside the current phosphor, on purpose.
 */
function PhosphorSwatch({ phosphor }: { phosphor: Phosphor }): ReactElement {
  const { ink, paper } = PHOSPHORS[phosphor];
  return (
    <span
      aria-hidden="true"
      className="inline-grid place-items-center size-[calc(var(--px)*4)] shrink-0 outline outline-1 outline-current"
      style={{ background: ink }}
    >
      <span className="size-[calc(var(--px)*2)]" style={{ background: paper }} />
    </span>
  );
}

const PHOSPHOR_OPTIONS = (Object.keys(PHOSPHORS) as Phosphor[]).map((p) => ({
  value: p,
  label: (
    <span className="flex items-center gap-2">
      <PhosphorSwatch phosphor={p} />
      {PHOSPHOR_LABELS[p]}
    </span>
  ),
}));

/** The phosphor setting: applied at once, in a dither fade of the whole page. */
function PhosphorSetting(): ReactElement {
  const [phosphor, setPhosphor] = usePhosphor();
  return (
    <section className="flex flex-col gap-4">
      <SectionTitle>Phosphor</SectionTitle>
      <ToggleGroup
        label="Phosphor"
        options={PHOSPHOR_OPTIONS}
        value={phosphor}
        onChange={(p) => ditherTransition(() => setPhosphor(p), { whole: true })}
      />
    </section>
  );
}

type DrawerProps = { open: boolean; onOpenChange: (open: boolean) => void };

/** The Settings drawer: one section per setting (the phosphor, for now). */
export function SettingsDrawer({ open, onOpenChange }: DrawerProps): ReactElement {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="right">
      <Drawer.Title>Settings</Drawer.Title>
      <Drawer.Body>
        <div className="flex flex-col gap-8">
          <PhosphorSetting />
        </div>
      </Drawer.Body>
      <Drawer.Actions>
        <Drawer.Close>Close</Drawer.Close>
      </Drawer.Actions>
    </Drawer>
  );
}

/** The top bar's Settings button and its drawer. */
export function SettingsButton({ defaultOpen = false }: { defaultOpen?: boolean }): ReactElement {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <IconButton aria-label="Settings" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {/* 16 x 16 at one cell per pixel, as the sidebar icons. */}
        <PixelIcon def={ICONS.settings} scale={1} />
      </IconButton>
      <SettingsDrawer open={open} onOpenChange={setOpen} />
    </>
  );
}
