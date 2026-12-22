import {
  createContext,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { reducedMotion } from "../styles/motion";
import { cx } from "../utils/cx";
import { hasFocusable } from "../utils/focusable";
import { Rule } from "./Rule";
import { Tag } from "./Tag";
import { useControlled } from "./useControlled";

/**
 * Variants of the tab strip. Only "terminal" exists today; the type stays
 * open for the ones to come (a folder, a rail).
 */
export const TABS_VARIANTS = ["terminal"] as const;
export type TabsVariant = (typeof TABS_VARIANTS)[number];

export const TABS_ACTIVATIONS = ["auto", "manual"] as const;
/** "auto": a tab opens when it gets the focus. "manual": on Enter or Space. */
export type TabsActivation = (typeof TABS_ACTIVATIONS)[number];

type TabsContext = {
  /** "" while no tab is open. */
  value: string;
  select: (value: string) => void;
  activation: TabsActivation;
  lazy: boolean;
  variant: TabsVariant;
  id: (part: "tab" | "panel", value: string) => string;
};

const Ctx = createContext<TabsContext | null>(null);

function useTabs(): TabsContext {
  const c = useContext(Ctx);
  if (!c) throw new Error("Tabs.List, Tabs.Tab and Tabs.Panel go inside <Tabs>.");
  return c;
}

type TabsProps = {
  /** The open tab (controlled): the application can keep it in the URL. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  activation?: TabsActivation;
  /** A panel is mounted the first time it opens, then kept. */
  lazy?: boolean;
  variant?: TabsVariant;
  className?: string;
  children: ReactNode;
};

/**
 * Tabs, composed: <Tabs> holds the state, <Tabs.List> the tablist,
 * <Tabs.Tab> each tab, <Tabs.Panel> each panel. Terminal style: the open tab
 * inverted with the ">" prompt, the others plain text, a solid rule under
 * the strip. No router here: the application syncs `value` with its URL
 * through `onValueChange`.
 */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  activation = "auto",
  lazy = false,
  variant = "terminal",
  className,
  children,
}: TabsProps): ReactElement {
  const [current, setCurrent] = useControlled(value, defaultValue ?? "", onValueChange);
  const base = useId();
  const select = (v: string) => {
    if (v !== current) setCurrent(v);
  };
  // Ids from the value, made safe for an id attribute.
  const id = (part: "tab" | "panel", v: string) => `${base}-${part}-${v.replace(/[^\w-]/g, "_")}`;
  return (
    <Ctx.Provider value={{ value: current, select, activation, lazy, variant, id }}>
      <div className={cx("flex min-h-0 flex-col", className)}>{children}</div>
    </Ctx.Provider>
  );
}

type ListProps = {
  /** Accessible name of the tab strip. */
  label: string;
  className?: string;
  children: ReactNode;
};

function TabsList({ label, className, children }: ListProps): ReactElement {
  const { activation, select } = useTabs();
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const tabs = [
      ...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'),
    ];
    const at = tabs.indexOf(e.target as HTMLButtonElement);
    if (at < 0) return;
    const to =
      e.key === "ArrowRight"
        ? (at + 1) % tabs.length
        : e.key === "ArrowLeft"
          ? (at - 1 + tabs.length) % tabs.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? tabs.length - 1
              : -1;
    if (to < 0) return;
    e.preventDefault();
    const tab = tabs[to];
    if (!tab) return;
    tab.focus();
    tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (activation === "auto" && tab.dataset.value) select(tab.dataset.value);
  };
  return (
    <div className={cx("shrink-0", className)}>
      {/* The strip scrolls when it overflows: pixel scrollbar, stable gutter. */}
      <div
        role="tablist"
        aria-label={label}
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
        className="flex gap-1 overflow-x-auto pb-1"
        style={{ scrollbarGutter: "stable" }}
      >
        {children}
      </div>
      <Rule variant="solid" semantic={false} />
    </div>
  );
}

type TabProps = {
  value: string;
  disabled?: boolean;
  /** After the label: a Tag, or a count (shown as an outline Tag). */
  badge?: ReactNode;
  children: ReactNode;
};

function TabsTab({ value, disabled, badge, children }: TabProps): ReactElement {
  const { value: open, select, id } = useTabs();
  const selected = open === value;
  return (
    <button
      type="button"
      role="tab"
      id={id("tab", value)}
      aria-controls={id("panel", value)}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      data-value={value}
      onClick={() => select(value)}
      className={cx(
        "flex shrink-0 items-center gap-2 whitespace-nowrap py-1 pr-3 text-[16px] leading-tight outline-none",
        disabled ? "cursor-not-allowed" : "cursor-pointer pinv-interactive",
        selected && "pinv",
      )}
    >
      <span aria-hidden="true" className="w-5 text-center">
        {selected ? ">" : ""}
      </span>
      <span style={disabled ? { mask: "var(--dither-mask)" } : undefined}>{children}</span>
      {badge !== undefined &&
        (typeof badge === "string" || typeof badge === "number" ? (
          <Tag variant="outline">{badge}</Tag>
        ) : (
          badge
        ))}
    </button>
  );
}

type PanelProps = {
  value: string;
  className?: string;
  children: ReactNode;
};

function TabsPanel({ value, className, children }: PanelProps): ReactElement | null {
  const { value: open, lazy, id } = useTabs();
  const selected = open === value;
  const [seen, setSeen] = useState(selected);
  if (selected && !seen) setSeen(true);
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  // Dither fade-in each time the panel opens (not at the first render).
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = ref.current;
    if (!selected || !el || reducedMotion()) return;
    el.classList.remove("pdither-in");
    void el.offsetWidth;
    el.classList.add("pdither-in");
  }, [selected]);
  // The Tab key stops on the panel itself only when nothing inside can take
  // the focus: re-read as the content changes (a panel that loads its data).
  const [empty, setEmpty] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!selected || !el) return;
    const read = () => setEmpty(!hasFocusable(el));
    read();
    const watch = new MutationObserver(read);
    watch.observe(el, {
      subtree: true,
      childList: true,
      attributeFilter: ["disabled", "hidden", "href", "inert", "tabindex"],
    });
    return () => watch.disconnect();
  }, [selected]);
  if (lazy && !seen) return null;
  return (
    <div
      ref={ref}
      role="tabpanel"
      id={id("panel", value)}
      aria-labelledby={id("tab", value)}
      // -1, not undefined: a panel that has the focus keeps it.
      tabIndex={empty ? 0 : -1}
      hidden={!selected}
      className={cx("pfocus-line min-h-0 flex-1 pt-4", className)}
    >
      {children}
    </div>
  );
}

Tabs.List = TabsList;
Tabs.Tab = TabsTab;
Tabs.Panel = TabsPanel;
