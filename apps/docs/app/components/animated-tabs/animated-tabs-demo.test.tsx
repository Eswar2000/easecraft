// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { AnimatedTabsDemo } from "./animated-tabs-demo";

afterEach(cleanup);

// These run the real AnimatedTabs, so they also cover what it leaves in the DOM.
function renderDemo() {
  const view = render(<AnimatedTabsDemo />);
  return {
    open: () => view.getByRole("tab", { selected: true }).textContent,
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    summary: () => view.getByRole("status").textContent,
    view,
  };
}

it("steps through the tabs in order, past the disabled one and around the ends", () => {
  const { open, press, view } = renderDemo();

  for (const [button, tab] of [
    ["Next", "Edits"],
    ["Next", "Page plan"],
    ["Next", "Proof"],
    ["Next", "Brief"],
    ["Previous", "Proof"],
  ] as const) {
    press(button);
    expect(open()).toBe(tab);
    // The keyboard enters the strip at its tab stop, which has to be the open tab.
    expect(
      view
        .getAllByRole("tab")
        .filter(({ tabIndex }) => tabIndex === 0)
        .map(({ textContent }) => textContent),
    ).toEqual([tab]);
  }
});

it("leaves only the last page when presses interrupt each other", () => {
  const { press, summary, view } = renderDemo();
  expect(summary()).toBe("Brief is open");

  for (const button of ["Next", "Next", "Next", "Previous", "Previous"]) {
    press(button);
  }

  expect(summary()).toBe("Page plan to Edits, from the left");
  expect(view.container.querySelectorAll(".desk-page")).toHaveLength(1);
  expect(view.getByRole("tabpanel", { name: "Edits" }).textContent).toContain(
    "55 words in, 43 out.",
  );

  fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
  press("Next");
  expect(summary()).toBe("Edits to Page plan, at once");
});
