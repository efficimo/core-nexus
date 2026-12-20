import type { ReactElement, ReactNode } from "react";
import { Tag, type TagTone } from "./Tag";

type BadgeVariant = "default" | "accent" | "connected" | "lime" | "error" | "warn" | "purple";

type Props = {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
};

/**
 * Without color, a status variant is read from its shape and icon:
 * neutral = outline; highlighted = solid; error and warning carry a sign.
 */
const VARIANT: Record<BadgeVariant, { tone: TagTone; icon?: string }> = {
  default: { tone: "outline" },
  accent: { tone: "solid" },
  connected: { tone: "solid", icon: "●" },
  lime: { tone: "solid" },
  purple: { tone: "solid" },
  error: { tone: "solid", icon: "✕" },
  warn: { tone: "outline", icon: "!" },
};

export function Badge({ children, variant = "default", className }: Props): ReactElement {
  const { tone, icon } = VARIANT[variant];
  return (
    <Tag tone={tone} className={className}>
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </Tag>
  );
}
