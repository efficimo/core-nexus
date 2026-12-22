import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { Slot } from "./Slot";

/** The props of the child as Slot renders it (Slot has no hook: a plain call). */
function render(child: Record<string, unknown>, own: Record<string, unknown>) {
  const el = Slot({ children: createElement("a", child, "old"), content: "new", ...own });
  assert.ok(el);
  return el.props as Record<string, unknown>;
}

test("a handler set on both sides runs the child's, then the component's", () => {
  const calls: unknown[] = [];
  const props = render(
    { onMouseEnter: (e: unknown) => calls.push(["child", e]) },
    { onMouseEnter: (e: unknown) => calls.push(["own", e]) },
  );
  (props.onMouseEnter as (e: string) => void)("event");
  assert.deepEqual(calls, [
    ["child", "event"],
    ["own", "event"],
  ]);
});

test("an unset handler leaves the child's alone", () => {
  const onClick = () => {};
  assert.equal(render({ onClick }, { onClick: undefined }).onClick, onClick);
  assert.equal(render({}, { onClick }).onClick, onClick);
});

test("classes joined, content replaced, the child's other props kept", () => {
  const props = render({ href: "/x", className: "b" }, { className: "a", "aria-current": "page" });
  assert.equal(props.className, "a b");
  assert.equal(props.children, "new");
  assert.equal(props.href, "/x");
  assert.equal(props["aria-current"], "page");
});
