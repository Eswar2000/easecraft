// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "./site-header";

const github = "https://github.com/Eswar2000/easecraft";
const primary = [
  ["Foundations", "/foundations/timeline"],
  ["Components", "#components"],
  ["Playground", "/playground"],
  ["GitHub", github],
] as const;

function setViewport(width: number, reducedMotion = true) {
  const viewport = Object.assign(new EventTarget(), { matches: width <= 1040 });
  const motion = Object.assign(new EventTarget(), { matches: reducedMotion });
  const colorScheme = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal("matchMedia", (query: string) => {
    if (query === "(max-width: 1040px)") return viewport;
    if (query === "(prefers-reduced-motion: reduce)") return motion;
    if (query === "(prefers-color-scheme: dark)") return colorScheme;
    throw new Error(`Unexpected media query: ${query}`);
  });

  return (nextWidth: number) => {
    act(() => {
      viewport.matches = nextWidth <= 1040;
      viewport.dispatchEvent(new Event("change"));
    });
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("SiteHeader", () => {
  it("keeps the desktop explorer's inline navigation and link order", () => {
    setViewport(1280);
    const view = render(<SiteHeader page="components" />);
    const nav = view.getByRole("navigation", { name: "Primary navigation" });

    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual(primary);
    expect(view.queryByRole("button", { name: /menu/i })).toBeNull();
    expect(within(nav).getByRole("link", { current: "page" }).textContent).toBe("Components");
  });

  it.each([1280, 390])("offers the theme beside the navigation at %ipx", (width) => {
    setViewport(width);
    const view = render(<SiteHeader page="playground" />);

    expect(view.getByRole("combobox", { name: "Theme" }).closest("nav")).toBeNull();
  });

  it.each([
    ["component", "Component navigation", ["/#components", "#delivery", "#api", "#accessibility"]],
    ["foundations", "Foundation navigation", ["/#components", "#usage", "#api", "#accessibility"]],
    ["composition", "Composition navigation", ["/", "/compositions", "#delivery"]],
    ["compositions", "Primary navigation", ["/", "/compositions", "/playground", github]],
    ["playground", "Primary navigation", ["/", "/playground", github]],
  ] as const)("preserves %s shortcuts at desktop width", (page, name, hrefs) => {
    setViewport(1041);
    const view = render(<SiteHeader page={page} />);
    const nav = view.getByRole("navigation", { name });

    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(hrefs);
    if (page === "compositions" || page === "playground") {
      expect(within(nav).getByRole("link", { current: "page" }).getAttribute("href")).toBe(
        `/${page}`,
      );
    }
  });

  it.each(["components", "component", "foundations", "playground", "reference"] as const)(
    "does not lead to the hidden compositions from the %s header or menu",
    (page) => {
      const resize = setViewport(1041);
      const view = render(<SiteHeader page={page} />);
      const leads = () =>
        view
          .getAllByRole("link")
          .filter((link) => /composition/iu.test(link.outerHTML))
          .map(({ textContent }) => textContent);
      expect(leads()).toEqual([]);

      resize(390);
      fireEvent.click(view.getByRole("button", { name: "Open navigation menu" }));
      expect(view.getByRole("link", { name: "Playground" })).toBeTruthy();
      expect(leads()).toEqual([]);
    },
  );

  it("opens without motion at 1040px, contains focus, and returns it on Escape", async () => {
    setViewport(1040);
    const view = render(<SiteHeader page="components" />);
    const trigger = view.getByRole("button", { name: "Open navigation menu" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(view.queryByRole("navigation")).toBeNull();

    fireEvent.click(trigger);
    const dialog = view.getByRole("dialog", { name: "Navigation" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    expect(dialog.getAttribute("data-easecraft-state")).toBe("open");
    const nav = within(dialog).getByRole("navigation", { name: "Primary navigation" });
    for (const [name, href] of primary) {
      expect(within(nav).getByRole("link", { name }).getAttribute("href")).toBe(href);
    }
    const first = within(nav).getByRole("link", { name: "Foundations" });
    await waitFor(() => {
      expect(document.activeElement).toBe(first);
    });
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    const close = within(dialog).getByRole("button", { name: "Close menu" });
    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(close, { key: "Escape" });
    expect(view.queryByRole("dialog")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });
  });

  it("offers site and local links together and closes without cancelling fragment navigation", async () => {
    setViewport(390);
    const view = render(
      <>
        <SiteHeader page="component" />
        <section id="api">
          <h2>API reference</h2>
        </section>
      </>,
    );
    fireEvent.click(view.getByRole("button", { name: "Open navigation menu" }));
    const nav = view.getByRole("navigation", { name: "Primary navigation" });
    expect(within(nav).getByRole("link", { name: "Playground" }).getAttribute("href")).toBe(
      "/playground",
    );
    expect(within(nav).getByRole("link", { name: "Delivery" }).getAttribute("href")).toBe(
      "#delivery",
    );

    fireEvent.click(within(nav).getByRole("link", { name: "API" }));
    expect(view.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(window.location.hash).toBe("#api");
      expect(document.activeElement).toBe(view.getByRole("heading", { name: "API reference" }));
    });
  });

  it("retains the normal-motion exit and clears an open modal when resizing to desktop", async () => {
    const resize = setViewport(768, false);
    const view = render(<SiteHeader page="playground" />);
    const trigger = view.getByRole("button", { name: "Open navigation menu" });
    fireEvent.click(trigger);
    const dialog = view.getByRole("dialog");
    expect(dialog.getAttribute("data-easecraft-state")).toBe("entering");
    fireEvent.click(view.getByRole("button", { name: "Close menu" }));
    expect(dialog.getAttribute("data-easecraft-state")).toBe("exiting");
    await waitFor(() => {
      expect(view.queryByRole("dialog")).toBeNull();
    });

    fireEvent.click(trigger);
    expect(view.getByRole("link", { current: "page" }).textContent).toBe("Playground");
    resize(1041);
    expect(view.queryByRole("dialog")).toBeNull();
    const desktop = view.getByRole("navigation", { name: "Primary navigation" });
    expect(document.activeElement).toBe(within(desktop).getByRole("link", { name: "Components" }));
    expect(document.body.style.pointerEvents).toBe("");
    resize(1024);
    expect(
      view.getByRole("button", { name: "Open navigation menu" }).getAttribute("aria-expanded"),
    ).toBe("false");
  });
});
