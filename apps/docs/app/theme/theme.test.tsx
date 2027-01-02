// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { setThemePreference, themePageColors, themeScript, themeStorageKey } from "./theme";
import { ThemeSelect } from "./theme-select";

const root = document.documentElement;

function setSystem(dark: boolean) {
  const query = Object.assign(new EventTarget(), { matches: dark });
  vi.stubGlobal("matchMedia", () => query);
  return (next: boolean) => {
    act(() => {
      query.matches = next;
      query.dispatchEvent(new Event("change"));
    });
  };
}

function shown() {
  return {
    theme: root.getAttribute("data-theme"),
    preference: root.getAttribute("data-theme-preference"),
    chrome: document.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
  };
}

/** What a visitor's browser does in <head>, before anything is painted. */
function loadPage() {
  for (const name of ["data-theme", "data-theme-preference"]) root.removeAttribute(name);
  document.querySelector('meta[name="theme-color"]')?.remove();
  window.eval(themeScript);
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  [null, false, "light", "system"],
  [null, true, "dark", "system"],
  ["light", true, "light", "light"],
  ["dark", false, "dark", "dark"],
  ["sepia", true, "dark", "system"],
] as const)(
  "starts with %s stored and a dark system %s in %s",
  (stored, dark, theme, preference) => {
    setSystem(dark);
    if (stored) window.localStorage.setItem(themeStorageKey, stored);

    loadPage();
    const first = shown();
    expect(first).toEqual({ theme, preference, chrome: themePageColors[theme] });

    // The module reaches the same result as the script, so starting React changes nothing.
    const view = render(<ThemeSelect />);
    window.dispatchEvent(new StorageEvent("storage", { key: themeStorageKey }));
    expect(shown()).toEqual(first);
    expect((view.getByRole("combobox", { name: "Theme" }) as HTMLSelectElement).value).toBe(
      preference,
    );
  },
);

it("starts from the system when storage is blocked, and keeps a choice for the page", () => {
  setSystem(true);
  const blocked = () => {
    throw new DOMException("Blocked", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);

  loadPage();
  expect(shown()).toMatchObject({ theme: "dark", preference: "system" });
  setThemePreference("light");
  expect(shown()).toMatchObject({ theme: "light", preference: "light" });

  write.mockRestore();
  setThemePreference("system");
  expect(shown()).toMatchObject({ theme: "dark", preference: "system" });
});

it("applies and stores an explicit choice, which then ignores the system", () => {
  const changeSystem = setSystem(false);
  loadPage();
  const view = render(<ThemeSelect />);
  const select = view.getByRole("combobox", { name: "Theme" }) as HTMLSelectElement;

  fireEvent.change(select, { target: { value: "dark" } });
  expect(shown()).toEqual({ theme: "dark", preference: "dark", chrome: themePageColors.dark });
  expect(window.localStorage.getItem(themeStorageKey)).toBe("dark");
  changeSystem(true);
  changeSystem(false);
  expect(shown().theme).toBe("dark");

  // The next route is a full page load.
  loadPage();
  expect(shown()).toMatchObject({ theme: "dark", preference: "dark" });
});

it("follows the system while System is chosen, and stores nothing for it", () => {
  const changeSystem = setSystem(false);
  window.localStorage.setItem(themeStorageKey, "light");
  loadPage();
  const view = render(<ThemeSelect />);

  fireEvent.change(view.getByRole("combobox", { name: "Theme" }), { target: { value: "system" } });
  expect(window.localStorage.getItem(themeStorageKey)).toBeNull();
  changeSystem(true);
  expect(shown()).toEqual({ theme: "dark", preference: "system", chrome: themePageColors.dark });
  changeSystem(false);
  expect(shown().theme).toBe("light");
});

it("catches up with other tabs and with pages the Back button restores", () => {
  setSystem(false);
  loadPage();
  const view = render(<ThemeSelect />);
  const select = view.getByRole("combobox", { name: "Theme" }) as HTMLSelectElement;

  window.localStorage.setItem(themeStorageKey, "dark");
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key: themeStorageKey }));
  });
  expect(shown().theme).toBe("dark");
  expect(select.value).toBe("dark");

  window.localStorage.setItem(themeStorageKey, "light");
  act(() => {
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
  });
  expect(shown().theme).toBe("light");
  expect(select.value).toBe("light");
});

it("renders on the server without reading the browser", () => {
  const html = renderToString(<ThemeSelect />);

  for (const option of ["light", "dark", "system"]) {
    expect(html).toContain(`data-option="${option}"`);
  }
});
