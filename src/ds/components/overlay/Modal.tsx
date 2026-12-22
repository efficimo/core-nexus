/**
 * The shared engine of Dialog and Drawer: a native <dialog> opened with
 * showModal() (top layer, the rest of the page inert, focus kept inside,
 * Escape), its open state controlled or not, the backdrop, the closing fade
 * and the parts (Title, Body, Actions, Close) with their ids wired to
 * aria-labelledby and aria-describedby. Internal: the DS exports Dialog and
 * Drawer.
 */
import {
  createContext,
  type ReactElement,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { reducedMotion } from "../../styles/motion";
import { cx } from "../../utils/cx";
import { focusables } from "../../utils/focusable";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { ICONS } from "../icons/icons";
import { PixelIcon } from "../icons/PixelIcon";
import { Rule } from "../Rule";
import { ToneMark, toneInverted } from "../tone";
import { enterModal, leaveModal } from "./modalStack";

export const MODAL_ROLES = ["dialog", "alertdialog"] as const;
export type ModalRole = (typeof MODAL_ROLES)[number];
export const MODAL_TONES = ["default", "info", "warning", "error", "danger"] as const;
export type ModalTone = (typeof MODAL_TONES)[number];

/** The open state, controlled (`open`) or not (`defaultOpen`). */
export type OpenStateProps = {
  /** Controlled: shown or not. */
  open?: boolean;
  /** Uncontrolled: shown at first. */
  defaultOpen?: boolean;
  /** Every request to open or close: Escape, backdrop, a Close part. */
  onOpenChange?: (open: boolean) => void;
};

export type ModalProps = OpenStateProps & {
  /** "alertdialog" for a confirmation that interrupts; implied by tone "danger". */
  role?: ModalRole;
  /**
   * Escape and a click on the backdrop close it (default). `false`: only an
   * explicit action does (a Close part, or `open` set to false).
   */
  dismissible?: boolean;
  /**
   * The gravity (tone.tsx): "warning", the sign in outline and "!" before the
   * title; "error" and "danger", the sign filled, "!!", the title inverted.
   * "danger" is a destructive confirmation: alertdialog, focus on cancel.
   */
  tone?: ModalTone;
  /**
   * What takes the first focus. Default: the cancel action of a danger modal,
   * else the first control of the body, then of the actions, then the cross.
   */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Title, Body, Actions. */
  children: ReactNode;
};

export function useOpenState({ open, defaultOpen = false, onOpenChange }: OpenStateProps) {
  const [inner, setInner] = useState(defaultOpen);
  const controlled = open !== undefined;
  const value = controlled ? open : inner;
  const set = useCallback(
    (next: boolean) => {
      if (!controlled) setInner(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );
  return [value, set] as const;
}

type ModalContextValue = {
  titleId: string;
  bodyId: string;
  tone: ModalTone;
  close: () => void;
  /** The Close part marked as the cancel action: the first focus of a danger modal. */
  cancelRef: RefObject<HTMLButtonElement | null>;
};

const ModalContext = createContext<ModalContextValue | null>(null);

function useModal(part: string): ModalContextValue {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error(`${part} must be inside a Dialog or a Drawer`);
  return ctx;
}

/** Phases of the shell: shown, closing (the fade plays), closed. */
type Phase = "open" | "closing" | "closed";

type ShellProps = Omit<ModalProps, keyof OpenStateProps> & {
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  /**
   * The panel: the parts are inside. `onEntered` must be called once its
   * entrance is over (focus is set then); `leaving` is true during the exit.
   */
  panel: (args: { onEntered: () => void; leaving: boolean; children: ReactNode }) => ReactNode;
  /**
   * The exit of the panel; resolves when it is over. Default: the dither
   * fade of the whole dialog.
   */
  exit?: (dialog: HTMLDialogElement) => Promise<void>;
};

/**
 * The dither fade-out of an element, as a promise; at once under reduced
 * motion. It also resolves when the fade is cut short: `finished` rejects as
 * soon as the element is hidden or removed, where no animationend ever fires.
 */
export async function ditherOut(el: HTMLElement): Promise<void> {
  if (reducedMotion()) return;
  el.classList.add("pdither-out");
  const fade = el
    .getAnimations()
    .find((a) => a instanceof CSSAnimation && a.animationName === "dither-out");
  await fade?.finished.catch(() => {});
  el.classList.remove("pdither-out");
}

export function ModalShell({
  isOpen,
  setOpen,
  role,
  dismissible = true,
  tone = "default",
  initialFocusRef,
  panel,
  exit,
  children,
}: ShellProps): ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const trigger = useRef<Element | null>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const id = useId();
  const titleId = `${id}-title`;
  const bodyId = `${id}-body`;

  // Opening: into the top layer at once; the panel plays its entrance and
  // calls onEntered. Closing: the exit plays, then the dialog leaves the top
  // layer and the focus goes back to what opened it.
  // The exit runs to its end once started: a ref, not the effect's cleanup
  // (the phase change re-runs the effect). It holds the exit under way, null
  // for none: one overtaken by a native close must not touch what follows.
  const leaving = useRef<symbol | null>(null);
  const exitRef = useRef(exit);
  exitRef.current = exit;
  const openRef = useRef(isOpen);
  openRef.current = isOpen;
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      leaving.current = null;
      trigger.current = document.activeElement;
      dialog.showModal();
      enterModal(dialog);
      setPhase("open");
      return;
    }
    if (!isOpen && dialog.open && !leaving.current) {
      const exiting = Symbol("exit");
      leaving.current = exiting;
      leaveModal(dialog);
      setPhase("closing");
      (exitRef.current ?? ditherOut)(dialog).then(() => {
        if (leaving.current !== exiting) return;
        leaving.current = null;
        // Opened again during the exit: it stays (the entrance is not replayed).
        if (openRef.current) {
          enterModal(dialog);
          setPhase("open");
          return;
        }
        if (dialog.open) dialog.close();
        setPhase("closed");
        const back = trigger.current;
        if (back instanceof HTMLElement && back.isConnected) back.focus();
      });
    }
  }, [isOpen]);

  // Unmounted while open: leave the top layer.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => {
      if (!dialog) return;
      leaveModal(dialog);
      if (dialog.open) dialog.close();
    };
  }, []);

  const close = useCallback(() => setOpen(false), [setOpen]);

  // Once the panel is in: `initialFocusRef`, the cancel action for a danger
  // modal, else the first control in this order: the body, the actions,
  // whatever else, the cross; else the dialog itself.
  const onEntered = useCallback(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const asked = initialFocusRef?.current ?? (tone === "danger" ? cancelRef.current : null);
    if (asked) {
      asked.focus();
      return;
    }
    // Already in a control (autoFocus, or a click during the entrance): it stays.
    const now = document.activeElement;
    if (now !== dialog && dialog.contains(now)) return;
    // A toast shown over the window is in it too, but not of it.
    const all = focusables(dialog).filter((el) => !el.closest(".ptoasts"));
    const inside = (part: string) => all.find((el) => el.closest(part));
    const first =
      inside("[data-modal-part='body']") ??
      inside("[data-modal-part='actions']") ??
      all.find((el) => el.dataset.modalPart !== "cross") ??
      all[0];
    (first ?? dialog).focus();
  }, [tone, initialFocusRef]);

  const onCancel = (e: SyntheticEvent<HTMLDialogElement>) => {
    // Escape: the shell closes with its exit, or not at all.
    e.preventDefault();
    if (dismissible) close();
  };

  // Closed by the browser on its own (a second Escape that the platform does
  // not let us cancel): keep the state in step, and drop the exit under way.
  const onClose = () => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return; // Opened again before this event came.
    leaving.current = null;
    leaveModal(dialog);
    if (isOpen) setOpen(false);
    setPhase("closed");
  };

  const alert = role === "alertdialog" || tone === "danger";
  return (
    <ModalContext.Provider value={{ titleId, bodyId, tone, close, cancelRef }}>
      <dialog
        ref={ref}
        className="pmodal"
        role={alert ? "alertdialog" : undefined}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        onCancel={onCancel}
        onClose={onClose}
      >
        {phase !== "closed" && (
          <>
            {/* The backdrop: scanlines over the page, fading in through the
                dither; a click closes. */}
            <div
              aria-hidden="true"
              data-backdrop=""
              className="pdither-in absolute inset-0"
              style={{ background: "var(--scanlines)" }}
              onClick={dismissible ? close : undefined}
            />
            {panel({
              onEntered,
              leaving: phase === "closing",
              children,
            })}
          </>
        )}
      </dialog>
    </ModalContext.Provider>
  );
}

/* ── Parts ─────────────────────────────────────────────────────────────── */

/**
 * The title: after the ">" prompt. A gravity puts its mark before it (the
 * sign, "!" or "!!", the hidden label); error and danger invert the row
 * (paper), merging into the frame's stroke.
 */
export function ModalTitle({
  children,
  closable = false,
}: {
  children: ReactNode;
  /**
   * A cross at the right of the title closes the window: for a window
   * without a cancel action, where a "Close" button would read as an
   * action on what it shows (closing an issue…).
   */
  closable?: boolean;
}): ReactElement {
  const { titleId, tone, close } = useModal("Title");
  const gravity = tone === "default" ? undefined : tone;
  return (
    <div className="shrink-0">
      <div className={cx("flex items-center gap-3 px-5 py-4", toneInverted(gravity) && "pinv")}>
        <span aria-hidden="true">&gt;</span>
        <h2
          id={titleId}
          className="flex min-w-0 flex-1 items-center gap-3 text-[20px] leading-tight"
        >
          {gravity && <ToneMark tone={gravity} />}
          <span className="min-w-0">{children}</span>
        </h2>
        {closable && (
          <IconButton
            aria-label="Close"
            data-modal-part="cross"
            onClick={close}
            className="shrink-0 self-start"
          >
            <PixelIcon def={ICONS.x} scale={4} />
          </IconButton>
        )}
      </div>
      <Rule variant="solid" semantic={false} />
    </div>
  );
}

/** The body: what the dialog says (aria-describedby). Scrolls when long. */
export function ModalBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}): ReactElement {
  const { bodyId } = useModal("Body");
  return (
    <div
      id={bodyId}
      data-modal-part="body"
      className={cx("pscroll min-h-0 flex-1 px-5 py-4", className)}
    >
      {children}
    </div>
  );
}

/** The actions, aligned right; the main one is a solid Button. */
export function ModalActions({ children }: { children: ReactNode }): ReactElement {
  return (
    <div
      data-modal-part="actions"
      className="flex shrink-0 flex-wrap items-center justify-end gap-3 px-5 py-4"
    >
      {children}
    </div>
  );
}

/**
 * A button that closes: the cancel action (outline). In a danger modal it
 * takes the first focus. `onClick` runs before the closing.
 */
export function ModalClose({
  children = "Cancel",
  onClick,
}: {
  children?: ReactNode;
  onClick?: () => void;
}): ReactElement {
  const { close, cancelRef } = useModal("Close");
  return (
    <Button
      ref={cancelRef}
      onClick={() => {
        onClick?.();
        close();
      }}
    >
      {children}
    </Button>
  );
}
