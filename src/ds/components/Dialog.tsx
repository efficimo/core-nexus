import { type ReactElement, type ReactNode, useState } from "react";
import { cx } from "../utils/cx";
import { Crt } from "./Crt";
import {
  MODAL_ROLES,
  MODAL_TONES,
  ModalActions,
  ModalBody,
  ModalClose,
  type ModalProps,
  type ModalRole,
  ModalShell,
  ModalTitle,
  type ModalTone,
} from "./overlay/Modal";
import { Frame } from "./primitives/Frame";
import { useControlled } from "./useControlled";

export type { ModalRole as DialogRole, ModalTone as DialogTone };
export { MODAL_ROLES as DIALOG_ROLES, MODAL_TONES as DIALOG_TONES };

export type DialogProps = ModalProps & {
  /** Corner radius in --px; unset: the global radius. */
  radius?: number;
  /** Width, in --px (default 120, at most the viewport). */
  width?: number;
  className?: string;
};

/**
 * Dialog: a modal window on the native <dialog> (showModal: top layer, the
 * rest inert, focus kept inside, Escape, focus back to the trigger). A Frame
 * over a scanline backdrop (--scanlines). Parts: Dialog.Title (after a ">" prompt, a
 * solid Rule under it), Dialog.Body, Dialog.Actions (right-aligned),
 * Dialog.Close (the cancel action). aria-labelledby and aria-describedby
 * point at the title and the body.
 * Entrance: the cathode-ray switch-on; exit: the dither fade. Under reduced
 * motion both are instant.
 * tone "danger": the title inverted, "!!" and the filled warning sign, role alertdialog, first focus on the
 * cancel action (Dialog.Close).
 */
function DialogRoot({
  open,
  defaultOpen = false,
  onOpenChange,
  radius,
  width = 120,
  className,
  ...modal
}: DialogProps): ReactElement {
  const [isOpen, setOpen] = useControlled(open, defaultOpen, onOpenChange);
  return (
    <ModalShell
      {...modal}
      isOpen={isOpen}
      setOpen={setOpen}
      panel={({ onEntered, children }) => (
        <DialogPanel radius={radius} width={width} className={className} onEntered={onEntered}>
          {children}
        </DialogPanel>
      )}
    />
  );
}

function DialogPanel({
  radius,
  width,
  className,
  onEntered,
  children,
}: {
  radius?: number;
  width: number;
  className?: string;
  onEntered: () => void;
  children: ReactNode;
}): ReactElement {
  // Mounted closed, then opened: the Crt plays its switch-on.
  const [on, setOn] = useState(false);
  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
      ref={(el) => {
        if (el && !on) requestAnimationFrame(() => setOn(true));
      }}
    >
      <Crt open={on} radius={radius} onOpened={onEntered} className="pointer-events-auto">
        <Frame
          radius={radius}
          className={cx("flex max-h-[calc(100vh-48px)] flex-col", className)}
          style={{ width: `min(calc(${width} * var(--px)), calc(100vw - 48px))` }}
        >
          {children}
        </Frame>
      </Crt>
    </div>
  );
}

export const Dialog = Object.assign(DialogRoot, {
  Title: ModalTitle,
  Body: ModalBody,
  Actions: ModalActions,
  Close: ModalClose,
});
