import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it } from "vitest";

import { AnimatedTabs } from "./animated-tabs.js";
import { MotionDialog } from "./motion-dialog.js";
import { MotionProvider } from "./motion-provider.js";
import { ToastStack } from "./toast-stack.js";

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("style");
});

/** Follows a declaration's `var()` chain up the tree, which jsdom leaves unresolved. */
function resolveVariables(element: HTMLElement, value: string): string {
  const start = value.indexOf("var(");
  if (start === -1) return value;

  let depth = 0;
  let end = start + 3;
  do {
    if (value[end] === "(") depth += 1;
    if (value[end] === ")") depth -= 1;
    end += 1;
  } while (depth > 0);

  const reference = value.slice(start + 4, end - 1);
  const comma = reference.indexOf(",");
  const name = comma === -1 ? reference : reference.slice(0, comma);
  let replacement = comma === -1 ? "" : reference.slice(comma + 1).trim();
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const override = node.style.getPropertyValue(name);
    if (override) {
      replacement = override;
      break;
    }
  }

  return resolveVariables(element, value.slice(0, start) + replacement + value.slice(end));
}

const styled = [
  ["dialog", "[data-easecraft-dialog-content]", ["background", "color", "border-radius"]],
  ["toast", "[data-easecraft-toast-content]", ["background", "color", "border-radius", "border"]],
  ["tabs", "[data-easecraft-tabs-indicator]", ["background"]],
] as const;

function readStyles(root: ParentNode = document) {
  return Object.fromEntries(
    styled.map(([name, selector, properties]) => {
      const element = root.querySelector<HTMLElement>(selector);
      if (!element) throw new Error(`Missing ${selector}`);
      return [
        name,
        properties.map((property) =>
          resolveVariables(element, element.style.getPropertyValue(property)).toLowerCase(),
        ),
      ];
    }),
  );
}

const getItem = (item: string) => item;
const tabs = (
  <AnimatedTabs aria-label="Views" getLabel={getItem} getValue={getItem} items={["One", "Two"]}>
    {getItem}
  </AnimatedTabs>
);
const toasts = <ToastStack onDismiss={() => undefined} items={[{ id: "saved", title: "Saved" }]} />;

function renderAll(portalContainer?: HTMLElement) {
  return render(
    <MotionProvider reducedMotion="always">
      {tabs}
      {toasts}
      <MotionDialog
        defaultOpen
        {...(portalContainer && { portalContainer })}
        title="Review"
        trigger={<button type="button">Open</button>}
      >
        Body
      </MotionDialog>
    </MotionProvider>,
  );
}

function setVariables(element: HTMLElement, variables: Readonly<Record<string, string>>) {
  for (const [name, value] of Object.entries(variables)) element.style.setProperty(name, value);
}

const sharedVariables = {
  "--easecraft-color-accent": "purple",
  "--easecraft-color-border": "teal",
  "--easecraft-color-surface": "navy",
  "--easecraft-color-text": "ivory",
  "--easecraft-radius-surface": "12px",
};

it("keeps the system colors and sizes when nothing is set", () => {
  renderAll();

  expect(readStyles()).toEqual({
    dialog: ["canvas", "canvastext", "6px"],
    tabs: ["currentcolor"],
    toast: ["canvas", "canvastext", "6px", "1px solid graytext"],
  });
});

it("themes every component from variables on the root", () => {
  setVariables(document.documentElement, sharedVariables);
  renderAll();

  expect(readStyles()).toEqual({
    dialog: ["navy", "ivory", "12px"],
    tabs: ["purple"],
    toast: ["navy", "ivory", "12px", "1px solid teal"],
  });
});

it("lets a component's own variable win over the shared one", () => {
  setVariables(document.documentElement, {
    ...sharedVariables,
    "--easecraft-dialog-background": "white",
    "--easecraft-tabs-indicator": "red",
    "--easecraft-toast-radius": "0px",
  });
  renderAll();

  expect(readStyles()).toEqual({
    dialog: ["white", "ivory", "12px"],
    tabs: ["red"],
    toast: ["navy", "ivory", "0px", "1px solid teal"],
  });
});

it("limits variables on a container to what is inside it, including a dialog portaled there", () => {
  const scope = document.createElement("div");
  setVariables(scope, sharedVariables);
  document.body.append(scope);
  renderAll(scope);

  // The dialog moved into the scope. The rest stayed where it was rendered.
  expect(readStyles()).toEqual({
    dialog: ["navy", "ivory", "12px"],
    tabs: ["currentcolor"],
    toast: ["canvas", "canvastext", "6px", "1px solid graytext"],
  });

  cleanup();
  render(tabs, { container: scope.appendChild(document.createElement("div")) });
  const indicator = scope.querySelector<HTMLElement>("[data-easecraft-tabs-indicator]");
  expect(indicator && resolveVariables(indicator, indicator.style.background)).toBe("purple");

  cleanup();
  scope.remove();
});

it("still lets a style prop replace the variables", () => {
  setVariables(document.documentElement, sharedVariables);
  render(
    <MotionDialog
      contentStyle={{ background: "beige" }}
      defaultOpen
      title="Review"
      trigger={<button type="button">Open</button>}
    >
      Body
    </MotionDialog>,
  );

  expect(screen.getByRole("dialog").style.background).toBe("beige");
});

it("sends the same variables from the server", () => {
  expect(renderToString(tabs)).toContain(
    "var(--easecraft-tabs-indicator, var(--easecraft-color-accent, currentColor))",
  );
});
