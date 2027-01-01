import { EMBLEM_NEXUS_PRIME } from "@core-nexus/components/icons/emblems";
import { cx, Frame, Inverted, PixelIcon, Rule, usePixelStyle } from "@core-nexus/ds";
import type { ReactElement, ReactNode } from "react";
import { Halo, Portrait } from "./Portrait";
import type { Member } from "./types";

const BOOT = ["init_architect", "load_modules", "connect_core", "build", "optimize", "elevate_"];

/** The gradient of the style, from ink to paper: the dithers in order. */
const RAMP = ["dither-25", "dither-25", "dither-50", "dither-50", "dither-75", "dither-75"];

function Ramp(): ReactElement {
  return (
    <span aria-hidden="true" className="flex gap-1 h-6">
      {RAMP.map((fill, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list, never reordered
        <span key={i} className="w-2" style={{ background: `var(--${fill})` }} />
      ))}
      <span className="w-2 bg-paper" />
      <span className="w-2 bg-paper" />
    </span>
  );
}

/** One of the small screens around the bust. */
function Screen({ className, children }: { className: string; children: ReactNode }) {
  return (
    <Frame aria-hidden="true" className={cx("absolute! hidden @min-[600px]:grid", className)}>
      {children}
    </Frame>
  );
}

/** The light of a portrait is the light of the screen: on a light phosphor the card is inverted. */
function OnDark({ children }: { children: ReactNode }): ReactElement {
  const { phosphor } = usePixelStyle();
  if (phosphor !== "paper") return <>{children}</>;
  return <Inverted style={{ background: "transparent" }}>{children}</Inverted>;
}

/**
 * The card of a member: the bust in a 1-bit dither over its halo, the name
 * plate under it. From 600 px wide the small screens come around the bust
 * (the emblem of Nexus Prime, boot log, icon of the member, motto); under that
 * the bust stands alone and the icon goes to the plate.
 */
export function ArchitectCard({ member }: { member: Member }): ReactElement {
  return (
    <OnDark>
      <Frame as="article" radius={4} className="@container w-full">
        <div className="relative h-[520px] overflow-hidden mx-1 mt-1">
          <Halo />

          <Screen className="left-4 top-27 size-33 place-items-center">
            <PixelIcon def={EMBLEM_NEXUS_PRIME} scale={2} />
          </Screen>
          <Screen className="left-4 top-64 w-37 px-3 py-3 gap-1">
            {BOOT.map((line) => (
              <span key={line} className="font-display text-[10px] leading-[1.4] uppercase">
                &gt; {line}
              </span>
            ))}
          </Screen>
          <Screen className="right-4 top-27 size-33 place-items-center">
            <PixelIcon def={member.icon} scale={2} />
          </Screen>

          <Portrait member={member} />

          <Screen className="right-4 bottom-6 px-3 py-3 gap-1">
            {member.motto.map((word, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: words may repeat, the order is fixed
                key={i}
                className={cx(
                  "font-display text-[12px] leading-none uppercase py-1",
                  i === member.motto.length - 1 && "pinv px-1 -mx-1",
                )}
              >
                {word}
              </span>
            ))}
          </Screen>

          <div className="absolute left-0 top-0 p-4">
            <p className="pband font-display font-bold text-[14px] leading-[1.2] uppercase">
              Pixel
              <br />
              Architect
              <span className="hidden @min-[600px]:block font-normal text-[12px]">
                {"// Core Nexus"}
              </span>
            </p>
          </div>
        </div>

        <Rule variant="solid" semantic={false} />
        {/* No ground of its own: inverted, it merges into the stroke, and the frame cuts its corners. */}
        <footer className="flex items-center gap-3 @min-[600px]:gap-5 min-h-24 px-4 @min-[600px]:px-6 pt-4 pb-5 group-hover:pinv group-focus-visible:pinv">
          <PixelIcon def={member.icon} scale={1} className="shrink-0 @min-[600px]:hidden" />
          <PixelIcon
            def={EMBLEM_NEXUS_PRIME}
            scale={1}
            className="shrink-0 hidden @min-[600px]:block"
          />
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-bold text-[18px] @min-[600px]:text-[28px] leading-[1.1] uppercase">
              {member.name}
            </h3>
            <p className="mt-1 text-[18px] leading-none">{member.title}</p>
          </div>
          <span className="hidden @min-[600px]:block">
            <Ramp />
          </span>
        </footer>
      </Frame>
    </OnDark>
  );
}
