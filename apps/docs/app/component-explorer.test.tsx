// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { componentSlugs, getComponent, type ComponentSlug } from "easecraft-registry";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ComponentExplorer } from "./component-explorer";
import { writeField } from "./playground/fields";
import { decodePlaygroundSearchParams } from "./playground/playground-persistence";
import { getPlaygroundFields, toSettings } from "./playground/playground-state";

// Splitting text needs both, and jsdom has neither.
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
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve(), status: "loaded" },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "fonts");
  window.history.replaceState(null, "", "/");
});

// These run the real components, so they also cover what those leave in the DOM.
function renderExplorer(slug?: ComponentSlug) {
  if (slug) {
    window.history.replaceState(null, "", `#${slug}`);
  }
  const view = render(<ComponentExplorer />);
  const element = (selector: string) => {
    const match = view.container.querySelector<HTMLElement>(selector);
    if (!match) throw new Error(`Missing ${selector}`);
    return match;
  };

  return {
    element,
    names: () =>
      [...view.container.querySelectorAll(".sheet-row strong")].map(
        ({ textContent }) => textContent,
      ),
    open: () => view.queryByRole("article")?.querySelector("h3")?.textContent,
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    row: (name: string) => view.getByRole("link", { name: new RegExp(`^${name} \\w`, "u") }),
    search: (query: string) => {
      fireEvent.change(view.getByRole("searchbox"), { target: { value: query } });
    },
    view,
  };
}

it("opens the component in the address, back to the first one", async () => {
  const { open, row, view } = renderExplorer();
  expect(open()).toBe("Text Reveal");

  fireEvent.click(row("Number Ticker"));
  await waitFor(() => {
    expect(open()).toBe("Number Ticker");
  });
  expect(view.getByRole("link", { current: true })).toBe(row("Number Ticker"));

  act(() => {
    window.location.hash = "motion-policy";
  });
  await waitFor(() => {
    expect(window.location.hash).toBe("#motion-policy");
  });
  expect(open()).toBe("Number Ticker");

  window.history.go(-2);
  await waitFor(() => {
    expect(open()).toBe("Text Reveal");
  });
  // The first render in the file does its warming up here, which takes seconds on a busy machine.
}, 20_000);

it("shows a component from the address even when the search had hidden it", async () => {
  const { names, open, search } = renderExplorer();
  search("modal");
  expect(names()).toEqual(["Motion Dialog"]);

  act(() => {
    window.location.hash = "toast-stack";
  });
  await waitFor(() => {
    expect(open()).toBe("Toast Stack");
  });
  expect(names()).toHaveLength(9);
});

it.each([
  ["modal", ["Motion Dialog"]],
  ["feedback", ["Number Ticker", "Toast Stack"]],
  ["  Text  words ", []],
  ["list REMOVE", ["Staggered List"]],
])("finds %j by name, purpose or category and opens the first match", (query, expected) => {
  const { names, open, press, search, view } = renderExplorer("filter-grid");
  search(query);
  expect(names()).toEqual(expected);
  expect(open()).toBe(expected[0]);

  if (expected.length === 0) {
    expect(within(view.container).getByText(/^Nothing here matches/u)).toBeTruthy();
    press("Show every component");
  } else {
    expect(window.location.hash).toBe(`#${open()?.toLowerCase().replace(" ", "-") ?? ""}`);
    search("");
  }
  expect(names()).toHaveLength(9);
  expect(open()).toBe(expected[0] ?? "Filter Grid");
});

it.each(componentSlugs)("takes each setting of %s along to the playground", (slug) => {
  const { element, view } = renderExplorer(slug);
  const controls = element(".stage .doc-controls");
  const choices = [
    ...controls.querySelectorAll<HTMLElement>(".doc-segmented button, .doc-switch input"),
  ];
  const seen = new Set<string>();
  expect(view.getByRole("article", { name: getComponent(slug).name })).toBeTruthy();
  expect(choices.length).toBeGreaterThan(0);

  for (const choice of choices) {
    fireEvent.click(choice);
    const href = within(controls)
      .getByRole("link", { name: "Open in Playground" })
      .getAttribute("href");
    const sent = new URL(href ?? "", window.location.href).searchParams;
    const state = decodePlaygroundSearchParams(sent);
    if (!state) throw new Error(`The playground rejects ${href ?? ""}`);
    const received = toSettings(state);
    expect(sent.get("component")).toBe(slug);
    for (const [name, field] of Object.entries(getPlaygroundFields(slug))) {
      const value = received[name];
      if (sent.has(name) && value !== undefined) {
        expect(writeField(field, value, received), name).toBe(sent.get(name));
      }
    }
    // Everything else would get lost on the way.
    expect([...sent.keys()].filter((name) => !(name in received) && name !== "v")).toEqual([]);
    seen.add(sent.toString());
  }

  // A switch starts out on, so its one click is one setting.
  expect(seen.size).toBe(choices.length);
});

it("waits to play until it is in view, unless someone asks", () => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      disconnect() {
        return undefined;
      }
      observe() {
        return undefined;
      }
    },
  );
  const { element, press } = renderExplorer();
  expect(element(".doc-display").querySelector("[data-word]")).toBeNull();

  press("Replay");
  expect(element(".doc-display").querySelector("[data-word]")).toBeTruthy();
});

it("keeps focus in the stage when the last item is removed", () => {
  const { view } = renderExplorer("staggered-list");
  fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
  view.getByRole("button", { name: "Remove First" }).focus();

  for (let left = 5; left > 0; left -= 1) {
    fireEvent.click(document.activeElement ?? document.body);
  }
  expect(document.activeElement).toBe(view.getByRole("button", { name: "Replay" }));
});
