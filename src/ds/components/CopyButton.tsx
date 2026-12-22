import { type ComponentProps, type ReactElement, useEffect, useRef, useState } from "react";
import { TICK_MS } from "../styles/motion";
import { Button } from "./Button";

/** How long the answer stays on the button, in ticks (1.5 s). */
const ANSWER_TICKS = 30;

type Props = Omit<ComponentProps<typeof Button>, "children" | "onClick"> & {
  /**
   * What goes to the clipboard: a text (empty, the button is disabled), or a
   * function that makes it on click, when it is long to build.
   */
  text: string | (() => string | Promise<string>);
  /** Default "Copy". */
  label?: string;
  /** Shown for a moment once copied. Default "Copied". */
  copiedLabel?: string;
  /** Shown for a moment when the clipboard refuses. Default "Copy failed". */
  failedLabel?: string;
};

/**
 * Copies a text and answers on the button for a moment: copied, or failed
 * (clipboard refused by the browser, page not served over HTTPS). The answer
 * is also announced to screen readers. Compact by default; the other props
 * are those of Button.
 */
export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  failedLabel = "Copy failed",
  size = "sm",
  disabled,
  ...rest
}: Props): ReactElement {
  const [answer, setAnswer] = useState<"copied" | "failed">();
  const timer = useRef(0);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    let next: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(typeof text === "string" ? text : await text());
    } catch {
      next = "failed";
    }
    // Gone while the browser was asking for the permission.
    if (!mounted.current) return;
    setAnswer(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAnswer(undefined), ANSWER_TICKS * TICK_MS);
  };

  const said = answer && (answer === "copied" ? copiedLabel : failedLabel);
  return (
    <>
      <Button {...rest} size={size} disabled={disabled || text === ""} onClick={copy}>
        {said ?? label}
      </Button>
      <span role="status" className="sr-only">
        {said}
      </span>
    </>
  );
}
