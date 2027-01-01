// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { AnimatedAccordionDemo } from "./animated-accordion-demo";

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect() {
        return undefined;
      }
      observe() {
        return undefined;
      }
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// These run the real AnimatedAccordion, so they also cover what it leaves in the DOM.
function renderDemo() {
  const view = render(<AnimatedAccordionDemo />);
  const line = (name: string) => view.getByRole("button", { name });
  return {
    line,
    open: () =>
      view.queryAllByRole("button", { expanded: true }).map(({ textContent }) => textContent),
    press: (name: string) => {
      fireEvent.click(line(name));
    },
    view,
  };
}

const first = "Say the main thing first";
const rest = "Keep the rest between the lines";
const room = "Make room when someone asks";
const close = "Close up when they move on";

it("keeps one line open, then any number, and returns to the last one opened", () => {
  const { open, press } = renderDemo();
  expect(open()).toEqual([first]);

  press(room);
  expect(open()).toEqual([room]);

  press("Any number");
  press(rest);
  expect(open()).toEqual([rest, room]);

  press("Open all");
  expect(open()).toEqual([first, rest, room, close]);
  press("Close all");
  expect(open()).toEqual([]);

  press(room);
  press(first);
  press("One");
  expect(open()).toEqual([first]);
});

it("returns focus to a line that is closed from inside its own panel", () => {
  const { line, open, press } = renderDemo();
  press(close);

  const inside = line("Close this line");
  inside.focus();
  fireEvent.click(inside);

  expect(open()).toEqual([]);
  expect(document.activeElement).toBe(line(close));
});

it("offers no way to close the last line while one has to stay open", () => {
  const { line, open, press, view } = renderDemo();
  press(first);
  expect(open()).toEqual([]);

  const keepOne = view.getByRole("checkbox", { name: "One always stays open" });
  fireEvent.click(keepOne);
  expect(open()).toEqual([first]);

  press(close);
  press(close);
  expect(open()).toEqual([close]);
  expect(line(close).getAttribute("aria-disabled")).toBe("true");
  expect(line("Close this line").hasAttribute("disabled")).toBe(true);
});
