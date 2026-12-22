import {
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { ToneMark } from "./tone";

type FieldContextValue = {
  /** Id for the control: the label points to it. */
  id: string;
  /** Id of the error message, for aria-describedby; undefined without error. */
  errorId?: string;
  invalid: boolean;
  /** A text control (Input, Textarea) declares itself: the label becomes a <label>. */
  register: () => () => void;
};

const FieldContext = createContext<FieldContextValue | null>(null);

/**
 * For the text controls of the design system: id, aria-describedby and
 * aria-invalid from the enclosing Field. Explicit props win. `invalid` is the
 * control's own prop: marked by it, by aria-invalid or by the Field's error.
 */
export function useFieldControl(props: {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
  invalid?: boolean;
}): { id?: string; "aria-describedby"?: string; "aria-invalid"?: true } {
  const field = useContext(FieldContext);
  const register = field?.register;
  useLayoutEffect(() => register?.(), [register]);
  const own = props["aria-invalid"];
  const invalid = props.invalid || (own && own !== "false") || field?.invalid;
  const describedBy = [props["aria-describedby"], field?.errorId].filter(Boolean).join(" ");
  return {
    id: props.id ?? field?.id,
    "aria-describedby": describedBy || undefined,
    "aria-invalid": invalid ? true : undefined,
  };
}

type Props = {
  label: string;
  /** Id of the control, to link the label. Default: generated, for Input and Textarea. */
  htmlFor?: string;
  /** Action placed to the right of the input, typically a `<Button>`. */
  action?: ReactNode;
  /** Error message, announced to screen readers and linked to the control. */
  error?: ReactNode;
  children: ReactNode;
};

/**
 * Labeled field: label in the display font, the control, and an optional
 * action on the same line. An Input or Textarea inside gets the label's id,
 * the error as aria-describedby and aria-invalid on its own.
 */
export function Field({ label, htmlFor, action, error, children }: Props): ReactElement {
  const generated = useId();
  const id = htmlFor ?? `${generated}-control`;
  const errorId = error ? `${generated}-error` : undefined;
  const [controls, setControls] = useState(0);
  const ctx = useMemo<FieldContextValue>(
    () => ({
      id,
      errorId,
      invalid: Boolean(error),
      register: () => {
        setControls((n) => n + 1);
        return () => setControls((n) => n - 1);
      },
    }),
    [id, errorId, error],
  );
  // Without a text control (a segmented control…), the label is a plain caption.
  const Label = htmlFor || controls > 0 ? "label" : "span";
  return (
    <FieldContext.Provider value={ctx}>
      <div className="flex flex-col gap-3">
        <Label htmlFor={Label === "label" ? id : undefined} className="plabel-sm leading-none">
          {label}
        </Label>
        {action ? (
          <div className="flex flex-wrap items-stretch gap-5">
            <div className="flex-[1_1_320px] min-w-0 flex flex-col">{children}</div>
            {action}
          </div>
        ) : (
          children
        )}
        {error && (
          <span
            id={errorId}
            role="alert"
            className="inline-flex items-center gap-2 text-[16px] leading-none"
          >
            <ToneMark tone="error" />
            {error}
          </span>
        )}
      </div>
    </FieldContext.Provider>
  );
}
