import { type ReactElement, useId, useState } from "react";
import { cx } from "../utils/cx";
import { IconButton } from "./IconButton";
import { Input } from "./Input";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { Tag } from "./Tag";

/** Default normalisation: trimmed, lower case, inner spaces as dashes. */
export function slugTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, "-");
}

type Props = {
  tags: readonly string[];
  onAdd?: (tag: string) => void;
  onRemove?: (tag: string) => void;
  /** Accessible name of the group, read before the tags. Default "Tags". */
  label?: string;
  placeholder?: string;
  maxLength?: number;
  /** Turns the typed text into a tag; an empty result adds nothing. */
  normalize?: (raw: string) => string;
  /** Prefix drawn before each tag (aria-hidden). Default "#"; "" for none. */
  prefix?: string;
  disabled?: boolean;
  className?: string;
};

/**
 * Editable list of tags: outline Tags with a pixel cross to remove each
 * one, and an Input with a pixel plus to add. Enter adds too. A duplicate
 * adds nothing: it stays in the input, which shakes and turns invalid.
 */
export function TagEditor({
  tags,
  onAdd,
  onRemove,
  label = "Tags",
  placeholder = "New tag…",
  maxLength = 32,
  normalize = slugTag,
  prefix = "#",
  disabled,
  className,
}: Props): ReactElement {
  const [draft, setDraft] = useState("");
  const [shake, setShake] = useState(0);
  const inputId = useId();

  function commit() {
    const tag = normalize(draft);
    if (!tag) {
      setDraft("");
      return;
    }
    if (tags.includes(tag)) {
      // A duplicate stays in the input, marked invalid; each new Enter
      // replays the shake, typing clears the mark.
      setShake((n) => n + 1);
      return;
    }
    onAdd?.(tag);
    setDraft("");
  }

  return (
    <fieldset
      aria-label={label}
      className={cx("flex flex-col gap-3 m-0 p-0 border-0 min-w-0", className)}
    >
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-2 m-0 p-0 list-none">
          {tags.map((t) => (
            <li key={t}>
              <Tag variant="outline" className="gap-2 pr-1">
                <span>
                  {prefix && <span aria-hidden="true">{prefix}</span>}
                  {t}
                </span>
                {onRemove && (
                  <button
                    type="button"
                    className="pinv-interactive outline-none inline-flex items-center justify-center size-5 cursor-pointer disabled:cursor-not-allowed"
                    onClick={() => onRemove(t)}
                    aria-label={`Remove tag ${t}`}
                    disabled={disabled}
                  >
                    <PixelIcon def={ICONS.cross} scale={2} />
                  </button>
                )}
              </Tag>
            </li>
          ))}
        </ul>
      )}
      {onAdd && (
        <Input
          id={inputId}
          aria-label={`Add to ${label}`}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setShake(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
          }}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          invalid={shake > 0}
          shakeKey={shake}
          suffix={
            <IconButton
              aria-label="Add tag"
              aria-controls={inputId}
              onClick={commit}
              disabled={disabled}
            >
              <PixelIcon def={ICONS.plus} scale={2} />
            </IconButton>
          }
        />
      )}
    </fieldset>
  );
}
