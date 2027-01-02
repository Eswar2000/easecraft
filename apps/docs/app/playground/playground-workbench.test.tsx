// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { componentSlugs, getComponent, type ComponentSlug } from "easecraft-registry";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { generatePlaygroundCode, getPlaygroundInstallCommand } from "./playground-code";
import {
  decodePlaygroundSearchParams,
  decodePlaygroundStorage,
  playgroundStorageKey,
} from "./playground-persistence";
import {
  changePlaygroundState,
  getDefaultPlaygroundState,
  type PlaygroundState,
} from "./playground-state";
import { PlaygroundWorkbench } from "./playground-workbench";

const copied = vi.fn<(text: string) => Promise<void>>();

// Splitting text needs the first two, and jsdom has none of these.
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
  Object.defineProperty(Element.prototype, "scrollTo", { configurable: true, value: vi.fn() });
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  copied.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: copied },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "fonts");
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(Element.prototype, "scrollTo");
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const getDefaultCode = (slug: ComponentSlug) =>
  generatePlaygroundCode(getDefaultPlaygroundState(slug), "package", 48).trimEnd();

/** Runs the real component. Most tests go without motion, so that everything is there at once. */
function open(
  slug: ComponentSlug,
  changes: Parameters<typeof changePlaygroundState>[1] = { reducedMotion: true },
) {
  const state = changePlaygroundState(getDefaultPlaygroundState(slug), changes);
  const view = render(<PlaygroundWorkbench initialState={state} />);
  const region = (name: string) => within(view.getByRole("region", { name }));

  return {
    code: () => view.getByRole("group", { name: "Code" }).textContent.trimEnd(),
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    region,
    settings: region("Settings"),
    shared: () => decodePlaygroundSearchParams(new URLSearchParams(window.location.search)),
    stage: region("Stage"),
    type: (name: string, value: string) => {
      fireEvent.change(region("Settings").getByRole("textbox", { name }), { target: { value } });
    },
    /** Opens a group of settings, which closes the one before. */
    unfold: (title: string) => {
      fireEvent.click(region("Settings").getByRole("button", { name: title }));
    },
    view,
  };
}

describe("settings", () => {
  it.each([
    ["text-reveal", "Text, Split, Duration, Stagger, Delay, Preset, Distance, Easing"],
    [
      "number-ticker",
      "From, Value, Prefix, Suffix, Decimals, Locale, Duration, Delay, Easing, Announce",
    ],
    [
      "staggered-list",
      "Items, Interval, Max delay, Order, Delay, Preset, Duration, Distance, Easing, Exit duration, Exit easing, Reorder easing",
    ],
    [
      "animated-tabs",
      "Items, Starts with, Duration, Distance, Easing, Panel easing, Orientation, Activation mode, Loop from the last tab to the first",
    ],
    [
      "animated-accordion",
      "Items, Mode, Starts with, Collapsible, so that all can be closed, Duration, Easing, Exit duration, Exit easing",
    ],
    [
      "motion-dialog",
      "Trigger, Title, Description, Close label, Dismissible with Escape or a click outside, Place, Backdrop, Duration, Distance, Easing, Exit duration, Exit easing",
    ],
    [
      "toast-stack",
      "Items, With a button to undo, Priority, Position, Limit, Duration, Swipe direction, Entry duration, Distance, Easing, Exit duration, Exit easing, Reflow duration, Reflow easing",
    ],
    [
      "filter-grid",
      "Starts with, Columns, Gap, Empty, Interval, Max delay, Order, Preset, Duration, Distance, Easing, Exit duration, Exit easing, Reorder easing",
    ],
    [
      "scroll-reveal",
      "Lines, Threshold, Root margin, Once, and not every time it comes back, Preset, Duration, Delay, Distance, Easing",
    ],
  ] as const)("are those of %s and no others", (slug, labels) => {
    const { view } = open(slug);
    const shown = view.container.querySelectorAll(
      ".bench-setting-label, .bench-settings .doc-switch",
    );

    expect([...shown].map(({ textContent }) => textContent).join(", ")).toBe(labels);
    expect(view.getByRole("heading", { level: 1 }).textContent).toBe(getComponent(slug).name);
  });

  it("all have a name, and are marked and reset where they are", () => {
    const { code, press, settings, view } = open("text-reveal", {});
    const controls = [
      ...view.container.querySelectorAll<HTMLInputElement>("input, select, textarea"),
    ];
    expect(
      controls.filter(
        (control) =>
          !control.hasAttribute("aria-labelledby") &&
          !control.hasAttribute("aria-label") &&
          !control.labels?.length,
      ),
    ).toEqual([]);
    expect(settings.queryByRole("button", { name: /^Reset/u })).toBeNull();

    press("Letters");
    expect(code()).toContain('split="characters"');
    expect(settings.getByText("1 changed")).toBeTruthy();

    press("Reset split");
    expect(code()).not.toContain("split");
    // The button that was pressed is gone, so the focus has to be somewhere else.
    expect(settings.getByRole("group", { name: "Split" }).contains(document.activeElement)).toBe(
      true,
    );
  });

  it("have one group open at a time, and never none", () => {
    const { settings, unfold } = open("text-reveal", { duration: 500, reducedMotion: true });
    const opened = () =>
      settings
        .getAllByRole("button", { expanded: true })
        .map(({ textContent }) => textContent.trim());
    expect(opened()).toEqual(["Content"]);

    // Closed groups say as well that something in them was changed.
    unfold("Timing 1 changed");
    expect(opened()).toEqual(["Timing 1 changed"]);
    expect(settings.queryByRole("textbox", { name: "Text" })).toBeNull();

    unfold("Timing 1 changed");
    expect(opened()).toEqual(["Timing 1 changed"]);
    expect(settings.getByRole("slider", { name: "Duration" })).toBeTruthy();
  });

  it.each([
    ["as it moves", {}, 2],
    ["at once without motion", { reducedMotion: true }, 1],
  ])("open from their start %s, and can be scrolled after that", async (_, changes, steps) => {
    let resize: () => void = () => undefined;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly notify: () => void;
        constructor(notify: () => void) {
          this.notify = notify;
        }
        disconnect() {
          return undefined;
        }
        observe(target: Element) {
          if (target.matches(".bench-group")) {
            resize = this.notify;
          }
        }
      },
    );
    const { unfold, view } = open("staggered-list", changes);
    const panel = view.container.querySelector<HTMLElement>(".bench-settings");
    const group = view.container.querySelectorAll<HTMLElement>(".bench-group")[1];
    if (!panel || !group) throw new Error("Missing the groups");
    // The group above it has closed, and is only a heading now.
    Object.defineProperties(group, { offsetParent: { value: panel }, offsetTop: { value: 48 } });
    unfold("Taking turns");

    for (let step = 0; step < steps; step += 1) {
      panel.scrollTop = 300;
      resize();
      expect(panel.scrollTop).toBe(48);
    }

    await waitFor(() => {
      expect(group.querySelector('[data-easecraft-state="open"]')).toBeTruthy();
    });
    panel.scrollTop = 300;
    resize();
    expect(panel.scrollTop).toBe(300);
  });

  it("let a number be typed digit by digit, and only correct it at the end", () => {
    const { code, settings, unfold } = open("text-reveal");
    unfold("Timing");
    const input = settings.getByRole<HTMLInputElement>("spinbutton", { name: "Duration" });
    fireEvent.change(input, { target: { value: "5" } });
    expect(input.value).toBe("5");
    expect(code()).not.toContain("duration");

    fireEvent.change(input, { target: { value: "500" } });
    expect(code()).toContain("duration={500}");

    fireEvent.change(input, { target: { value: "5000" } });
    fireEvent.blur(input);
    expect(input.value).toBe("1200");
    expect(code()).toContain("duration={1200}");
  });

  it("add and remove items without losing the focus", async () => {
    const { code, press, settings, stage, type } = open("animated-tabs");
    press("Add a tab");
    expect(document.activeElement).toBe(settings.getByRole("textbox", { name: "Title of tab 4" }));
    type("Title of tab 4", "Print");
    await waitFor(() => {
      expect(stage.getByRole("tab", { name: "Print" })).toBeTruthy();
    });
    expect(code()).toContain('label: "Print"');

    press("Remove tab 4");
    press("Remove tab 1");
    expect(document.activeElement).toBe(settings.getByRole("textbox", { name: "Title of tab 1" }));
    expect(stage.getAllByRole("tab").map(({ textContent }) => textContent)).toEqual([
      "Edits",
      "Proof",
    ]);

    press("Remove tab 2");
    expect(settings.getByRole<HTMLButtonElement>("button", { name: "Remove tab 1" }).disabled).toBe(
      true,
    );
  });

  it("keep the focus when a reset replaces what had it", () => {
    const { press, settings } = open("scroll-reveal");
    press("Add a line");
    press("Remove line 1");
    press("Remove line 1");
    press("Remove line 1");
    press("Reset lines");

    expect(settings.getAllByRole("textbox")).toHaveLength(3);
    expect(document.activeElement).toBe(settings.getByRole("textbox", { name: "Title of line 1" }));
  });
});

describe("the stage", () => {
  type StageQueries = ReturnType<typeof open>["stage"];
  const shows: Readonly<Record<ComponentSlug, (stage: StageQueries) => unknown>> = {
    "animated-accordion": (stage) => stage.getByText(/^As tall as its words/u),
    "animated-tabs": (stage) => stage.getByRole("tab", { name: "Brief" }),
    "filter-grid": (stage) => stage.getByText("Jan"),
    "motion-dialog": (stage) => stage.getByRole("button", { name: "Delete the draft" }),
    "number-ticker": (stage) => stage.getAllByText("$12,480")[0],
    "scroll-reveal": (stage) => stage.getByText("So did this."),
    "staggered-list": (stage) => stage.getByRole("button", { name: "Remove Tweens" }),
    "text-reveal": (stage) => stage.getByText("Motion should explain what changed."),
    "toast-stack": (stage) => stage.getByText("Your changes are safe."),
  };

  it.each(componentSlugs)("runs %s, replays it and resets it", async (slug) => {
    const { code, press, stage, view } = open(slug, {});
    expect(shows[slug](stage)).toBeTruthy();
    expect(code()).toBe(getDefaultCode(slug));

    press("Ink");
    press("Replay");
    const dialog = view.queryByRole("dialog");
    if (dialog) {
      fireEvent.keyDown(dialog, { key: "Escape" });
      await waitFor(() => {
        expect(view.queryByRole("dialog")).toBeNull();
      });
    }
    press("Reset");
    expect(shows[slug](stage)).toBeTruthy();
    expect(code()).toBe(getDefaultCode(slug));
  });

  it.each([
    ["animated-tabs", {}, "tab", "Edits", 'defaultValue="edits"'],
    [
      "animated-accordion",
      { accordionMode: "multiple" },
      "button",
      "Where does the focus go?",
      'defaultValue={["panel-1", "panel-3"]}',
    ],
    ["filter-grid", {}, "button", "Longer", 'defaultValue="longer"'],
  ] as const)(
    "of %s writes what someone opens into the code",
    (slug, changes, role, name, line) => {
      const { code, stage } = open(slug, { ...changes, reducedMotion: true });
      fireEvent.click(stage.getByRole(role, { name }));

      expect(code()).toContain(line);
    },
  );

  it("opens the dialog for Replay, but not for a setting, and gives the focus back", async () => {
    const { press, stage, unfold, view } = open("motion-dialog");
    unfold("Behavior");
    press("Bottom");
    expect(view.queryByRole("dialog")).toBeNull();

    press("Replay");
    const dialog = await view.findByRole("dialog", { name: "Delete this draft?" });
    expect(view.container.querySelector(".bench-frame")?.contains(dialog)).toBe(true);
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep it" }));
    await waitFor(() => {
      expect(view.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(stage.getByRole("button", { name: "Delete the draft" }));
    });
  });

  it("goes to another tab and back for Replay, without changing the settings", () => {
    vi.useFakeTimers();
    try {
      const { code, press, stage } = open("animated-tabs");
      const selected = () => stage.getByRole("tab", { selected: true }).textContent;
      const before = code();
      press("Replay");
      expect(selected()).toBe("Edits");

      press("Replay");
      expect(selected()).toBe("Brief");

      press("Replay");
      act(() => {
        vi.advanceTimersByTime(900);
      });
      expect(selected()).toBe("Brief");
      expect(code()).toBe(before);
    } finally {
      vi.useRealTimers();
    }
  });

  it("removes and brings back items of the list, and keeps the focus there", () => {
    const { stage } = open("staggered-list");
    stage.getByRole("button", { name: "Remove Story" }).focus();

    for (let left = 6; left > 0; left -= 1) {
      fireEvent.click(document.activeElement ?? document.body);
    }
    const restore = stage.getByRole("button", { name: "Bring them back" });
    expect(document.activeElement).toBe(restore);

    fireEvent.click(restore);
    expect(stage.getAllByRole("listitem")).toHaveLength(6);
  });

  it("only forgets what was removed there when its item is gone", async () => {
    const list = open("staggered-list");
    fireEvent.click(list.stage.getByRole("button", { name: "Remove Paint" }));
    list.press("Remove item 6");
    list.press("Add an item");
    expect(list.stage.getByText("New item")).toBeTruthy();
    cleanup();
    window.history.replaceState(null, "", "/");

    const notices = open("toast-stack", { reducedMotion: true, toastLimit: 5 });
    const [first] = notices.stage.getAllByRole("button", { name: "Dismiss notification" });
    fireEvent.click(first ?? document.body);
    await waitFor(() => {
      expect(notices.stage.queryByText("Page saved")).toBeNull();
    });
    notices.press("Remove notice 1");
    expect(notices.stage.getByText("Ann replied")).toBeTruthy();

    // Sent by hand, each one is a notice of its own.
    notices.press("Send another one");
    notices.press("Send another one");
    expect(notices.stage.getAllByText("Ann replied")).toHaveLength(2);
    expect(notices.stage.getAllByText("You are offline")).toHaveLength(2);
  });

  it("does not announce numbers when that is turned off", () => {
    const { view } = open("number-ticker", { announce: "off", reducedMotion: true });
    const live = 'output, [role="status"], [role="alert"], [aria-live]:not([aria-live="off"])';

    expect(view.container.querySelectorAll(`.bench-frame :is(${live})`)).toHaveLength(0);
  });

  it("says that nothing moves when the system asks for less motion", () => {
    vi.stubGlobal("matchMedia", (query: string) =>
      Object.assign(new EventTarget(), { matches: query.includes("reduced-motion") }),
    );
    const timing = open("text-reveal", {}).region("Timing chart");

    expect(timing.getByText("Your system asks for less motion, so nothing moves.")).toBeTruthy();
    expect(timing.getByText("at once")).toBeTruthy();
    expect(timing.getByRole<HTMLInputElement>("checkbox", { name: "Slow motion" }).disabled).toBe(
      true,
    );
  });
});

it("shows the settings beside the stage when the timing was chosen below it", () => {
  const { view } = open("text-reveal");
  const [below, beside] = view
    .getAllByRole("group", { name: "Show" })
    .map((group) => within(group));
  if (!below || !beside) throw new Error("Missing a switch");
  fireEvent.click(below.getByRole("button", { name: "Timing" }));

  expect(below.getByRole("button", { pressed: true }).textContent).toBe("Timing");
  expect(beside.getByRole("button", { pressed: true }).textContent).toBe("Settings");
  expect(beside.queryByRole("button", { name: "Timing" })).toBeNull();
});

it("marks what the settings changed in the code, and explains the marks above it", () => {
  const { press, view } = open("text-reveal", {});
  const code = view.getByRole("group", { name: "Code" });
  const marked = () =>
    [...code.querySelectorAll("mark")].map(({ textContent }) => textContent.trim());
  expect(marked()).toEqual([]);
  expect(view.queryByText("Your changes")).toBeNull();

  press("Letters");
  expect(marked()).toEqual(['<TextReveal split="characters">']);
  // Before the code, where it does not scroll away with it.
  const order = view.getByText("Your changes").compareDocumentPosition(code);
  expect(order).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

describe("links and copies", () => {
  it("keep the address and the last session up to date, and open both again", () => {
    const { press, shared, unfold, view } = open("staggered-list", {});
    unfold("Taking turns");
    expect(window.location.search).toBe("");

    press("Last to first");
    const expected = changePlaygroundState(getDefaultPlaygroundState("staggered-list"), {
      order: "reverse",
    });
    expect(shared()).toEqual(expected);
    expect(decodePlaygroundStorage(window.localStorage.getItem(playgroundStorageKey))).toEqual(
      expected,
    );

    // Coming back to the page renders it from what the server knew, but the address is newer.
    view.unmount();
    expect(open("staggered-list", {}).code()).toContain('order="reverse"');
  });

  it("work without storage, which private windows can refuse", () => {
    const refuse = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "QuotaExceededError");
    });
    const { press, shared } = open("text-reveal", {});
    press("Letters");

    expect(refuse).toHaveBeenCalled();
    expect(shared()).toMatchObject({ split: "characters" });
    refuse.mockRestore();
  });

  it("do not take anything along to another component", () => {
    const list = open("staggered-list", {});
    list.unfold("Taking turns");
    list.press("Last to first");
    list.view.unmount();
    window.history.replaceState(null, "", "/playground?v=1&component=filter-grid");

    expect(open("filter-grid", {}).code()).toBe(getDefaultCode("filter-grid"));
  });

  it("hold the chosen mode, with the code laid out for a file", async () => {
    const state: PlaygroundState = changePlaygroundState(getDefaultPlaygroundState("toast-stack"), {
      codeMode: "copy-source",
      toastLimit: 4,
    });
    const { press, view } = open("toast-stack", { toastLimit: 4 });
    press("Copy source");
    press("Copy link");
    press("Copy install command");
    press("Copy code");
    await waitFor(() => {
      expect(copied).toHaveBeenCalledTimes(3);
    });

    const [link = "", command, code] = copied.mock.calls.map(([text]) => text);
    expect(decodePlaygroundSearchParams(new URL(link).searchParams)).toEqual(state);
    expect(command).toBe(getPlaygroundInstallCommand(state));
    expect(code).toBe(generatePlaygroundCode(state));
    expect(view.getByRole("link", { name: "Copy them from the docs" }).getAttribute("href")).toBe(
      "/components/toast-stack#delivery",
    );
  });

  it("tell whether something was copied", async () => {
    const { press, view } = open("text-reveal");
    press("Copy link");
    expect(await view.findByText("The link is on your clipboard.")).toBeTruthy();

    cleanup();
    copied.mockRejectedValue(new Error("denied"));
    const refused = open("text-reveal");
    refused.press("Copy link");
    expect(
      await refused.view.findByText("Your browser did not let the link be copied."),
    ).toBeTruthy();
  });
});
