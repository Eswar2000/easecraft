// @vitest-environment jsdom

import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { setThemePreference } from "../theme/theme";
import { ThemeSelect } from "../theme/theme-select";
import { playgroundStorageKey } from "./playground-persistence";
import { PlaygroundWorkbench } from "./playground-workbench";
import { StyleContract } from "./style-contract";

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, "", "/playground");
  vi.stubGlobal("matchMedia", (query: string) =>
    Object.assign(new EventTarget(), { matches: query.includes("reduced-motion") }),
  );
});

afterEach(() => {
  cleanup();
  setThemePreference("system");
  vi.unstubAllGlobals();
});

it("applies exactly the CSS it shows, to the dialog as well, and takes it away again", () => {
  const view = render(<StyleContract />);
  const scope = view.getByRole("group", { name: "Styled components" });
  const shown = [
    ...view
      .getByRole("group", { name: "Your stylesheet" })
      .textContent.matchAll(/(--easecraft-[\w-]+): ([^;]+);/gu),
  ];

  expect(shown.length).toBeGreaterThan(0);
  for (const [, name = "", value] of shown) {
    expect(scope.style.getPropertyValue(name)).toBe(value);
  }

  fireEvent.click(within(scope).getByRole("button", { name: "Open dialog" }));
  expect(scope.contains(view.getByRole("dialog"))).toBe(true);
  fireEvent.keyDown(view.getByRole("dialog"), { key: "Escape" });

  fireEvent.click(view.getByRole("checkbox", { name: "Apply this CSS" }));
  for (const [, name = ""] of shown) expect(scope.style.getPropertyValue(name)).toBe("");
});

it("keeps the component and its edited settings when the theme changes", () => {
  const view = render(
    <>
      <ThemeSelect />
      <PlaygroundWorkbench />
    </>,
  );
  fireEvent.change(view.getByLabelText("Preview"), { target: { value: "text-reveal" } });
  fireEvent.change(view.getByLabelText("Duration"), { target: { value: "640" } });
  const before = view.getByLabelText("Generated React code").textContent;
  const preview = view.container.querySelector(".playground-viewport");
  expect(before).toContain("duration={640}");

  for (const value of ["dark", "light", "system"]) {
    fireEvent.change(view.getByRole("combobox", { name: "Theme" }), { target: { value } });
    expect(view.getByLabelText("Generated React code").textContent).toBe(before);
    expect(view.container.querySelector(".playground-viewport")).toBe(preview);
  }
  expect(window.location.search).not.toMatch(/theme/u);
  expect(window.localStorage.getItem(playgroundStorageKey) ?? "").not.toMatch(/theme/u);
});

it("lets paper follow the site's theme and holds the brand surfaces still", () => {
  const view = render(<PlaygroundWorkbench />);
  const theme = () =>
    view.container.querySelector(".playground-canvas")?.getAttribute("data-theme");

  expect(theme()).toBeNull();
  fireEvent.click(view.getByRole("button", { name: /ink/iu }));
  expect(theme()).toBe("light");
});
