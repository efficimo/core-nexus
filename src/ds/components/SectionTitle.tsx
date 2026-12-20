import type { ComponentProps, ReactElement, ReactNode } from "react";
import { cx } from "../utils/cx";
import { Rule } from "./Rule";
import { type GlitchOptions, type TextEffect, TypeText } from "./TypeText";

type Props = {
  children: ReactNode;
  /** Effect of a text title (`typewriter`, `glitch`); mixed content has none. */
  effect?: TextEffect;
  /** Settings of the `glitch` effect. */
  glitch?: GlitchOptions;
  /** Style of the line; default: the `--rule-*` tokens. */
  rule?: Omit<ComponentProps<typeof Rule>, "orientation" | "semantic" | "className">;
  className?: string;
};

/**
 * Section title: solid square, label, then a rule (dots by default) that
 * runs to the edge. The rule takes the usual Rule props.
 */
export function SectionTitle({ children, effect, glitch, rule, className }: Props): ReactElement {
  return (
    <div
      className={cx(
        "plabel-lg flex items-center gap-3 leading-none",
        "before:content-[''] before:size-3 before:shrink-0 before:bg-paper",
        className,
      )}
    >
      {typeof children === "string" ? (
        <TypeText {...glitch} text={children} effect={effect} />
      ) : (
        children
      )}
      {/* The heading itself is the structure: the line is decoration. */}
      <Rule {...rule} semantic={false} className="flex-1 w-auto" />
    </div>
  );
}
