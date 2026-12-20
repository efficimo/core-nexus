import { Button, Drawer } from "@core-nexus/ds";
import type { ReactElement } from "react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The board's name, in the title. */
  boardName?: string;
  /** Every custom field of the board's issues. */
  available: readonly string[];
  /** The fields shown on the cards, in this order. */
  cardFields: readonly string[];
  onCardFieldsChange: (fields: string[]) => void;
  /** The fields shown in an issue's dialog; null: every field with a value. */
  dialogFields: readonly string[] | null;
  onDialogFieldsChange: (fields: string[]) => void;
};

/** One toggle per field (pressed: shown); a field kept from before stays offered. */
function FieldToggles({
  label,
  hint,
  available,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  available: readonly string[];
  value: readonly string[];
  onChange: (fields: string[]) => void;
}): ReactElement {
  const names = [...new Set([...available, ...value])];
  const toggle = (name: string) =>
    onChange(value.includes(name) ? value.filter((f) => f !== name) : [...value, name]);
  return (
    <section className="flex flex-col gap-3">
      <h3 className="plabel-sm">{label}</h3>
      <p className="text-[15px] opacity-80">{hint}</p>
      <div className="flex flex-wrap gap-2">
        {names.map((name) => (
          <Button key={name} size="sm" selected={value.includes(name)} onClick={() => toggle(name)}>
            {name}
          </Button>
        ))}
      </div>
    </section>
  );
}

/**
 * The settings of one board, on this machine: the fields its cards show,
 * and those an issue's dialog shows on its right.
 */
export function BoardSettingsDrawer({
  open,
  onOpenChange,
  boardName,
  available,
  cardFields,
  onCardFieldsChange,
  dialogFields,
  onDialogFieldsChange,
}: Props): ReactElement {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="right" size={120}>
      <Drawer.Title closable>
        {boardName ? `Settings · ${boardName}` : "Board settings"}
      </Drawer.Title>
      <Drawer.Body>
        <div className="flex flex-col gap-6">
          <FieldToggles
            label="Card fields"
            hint="Shown on this board's cards, in this order."
            available={available}
            value={cardFields}
            onChange={onCardFieldsChange}
          />
          <FieldToggles
            label="Dialog fields"
            hint="Shown on the right of an issue's dialog, when they have a value. None chosen yet: all of them but State and Type, already in its header."
            available={available}
            value={dialogFields ?? available}
            onChange={onDialogFieldsChange}
          />
        </div>
      </Drawer.Body>
    </Drawer>
  );
}
