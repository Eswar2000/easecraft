// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import type { ComponentSlug } from "easecraft-registry";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDefaultPlaygroundState, parsePlaygroundState } from "./playground-state";
import { PlaygroundWorkbench } from "./playground-workbench";
import type { StageProps } from "./stages/stage";

// Stands in for every stage, and keeps what the workbench asks of it.
const stage = vi.hoisted((): { props: unknown; renders: number } => ({
  props: undefined,
  renders: 0,
}));
vi.mock("./stages", () => ({
  stages: new Proxy(
    {},
    {
      get: () => (props: unknown) => {
        stage.props = props;
        stage.renders += 1;
        return null;
      },
    },
  ),
}));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

function open<Slug extends ComponentSlug>(slug: Slug) {
  const view = render(
    <PlaygroundWorkbench initialState={parsePlaygroundState({ component: slug })} />,
  );

  return {
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    seen: () => stage.props as StageProps<Slug>,
    /** Drags a slider, which the stage follows when it has come to rest. */
    slide: (name: string, value: number) => {
      fireEvent.change(view.getByRole("slider", { name }), { target: { value } });
    },
    /** Opens a group of settings, which closes the one before. */
    unfold: (title: string) => {
      const settings = within(view.getByRole("region", { name: "Settings" }));
      fireEvent.click(settings.getByRole("button", { name: title }));
    },
    view,
    wait: () => {
      act(() => {
        vi.advanceTimersByTime(250);
      });
    },
  };
}

describe("playback", () => {
  it("plays once when a slider comes to rest, while the code follows at once", () => {
    const { seen, slide, unfold, view, wait } = open("text-reveal");
    const { renders } = stage;
    unfold("Timing");
    slide("Duration", 400);
    slide("Duration", 480);
    expect(stage.renders).toBe(renders);
    expect(view.getByRole("group", { name: "Code" }).textContent).toContain("duration={480}");
    expect(seen().motion.duration).toBe(300);
    expect(seen().take.count).toBe(0);

    wait();
    expect(seen().motion.duration).toBe(480);
    expect(seen().take).toEqual({ asked: false, count: 1 });
  });

  it("does not play for what cannot be seen in motion", () => {
    const { press, seen, slide, unfold, view, wait } = open("staggered-list");
    unfold("Leaving");
    slide("Exit duration", 400);
    wait();
    expect(seen().motion.exitDuration).toBe(400);

    press("Copy source");
    press("Ink");
    press("Phone");
    unfold("Content");
    fireEvent.change(view.getByRole("textbox", { name: "Title of item 1" }), {
      target: { value: "Plot" },
    });
    wait();
    expect(seen().settings.items[0]?.title).toBe("Plot");
    expect(seen().take.count).toBe(0);
  });

  it("replays what is set at this moment, and says that someone asked for it", () => {
    const { press, seen, slide, unfold } = open("motion-dialog");
    unfold("Opening");
    slide("Duration", 640);
    press("Replay");

    expect(seen().motion.duration).toBe(640);
    expect(seen().take).toEqual({ asked: true, count: 1 });
  });

  it("resets the settings, but not how someone looks at them", () => {
    const { press, seen, slide, unfold, view, wait } = open("scroll-reveal");
    press("Phone");
    press("Token overrides");
    unfold("Trigger");
    slide("Threshold", 0.8);
    fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
    wait();
    press("Reset");

    expect(seen().settings).toEqual({
      ...getDefaultPlaygroundState("scroll-reveal"),
      codeMode: "token-override",
      viewport: "mobile",
    });
    expect(seen().take.asked).toBe(false);
  });

  it("slows down everything but how long a notice stays, and keeps that out of the code", () => {
    const { seen, view } = open("toast-stack");
    const code = view.getByRole("group", { name: "Code" });
    const before = code.textContent;
    fireEvent.click(view.getByRole("checkbox", { name: "Slow motion" }));

    expect(seen().motion).toMatchObject({
      duration: 10_000,
      entryDuration: 1_200,
      exitDuration: 720,
      reflowDuration: 1_200,
    });
    expect(code.textContent).toBe(before);
  });

  it("puts what happens on the stage into the settings without playing", () => {
    const { seen, view } = open("animated-tabs");
    act(() => {
      seen().change({ tab: 2 });
    });

    expect(
      within(view.container).getByRole("option", { name: "Proof", selected: true }),
    ).toBeTruthy();
    expect(view.getByRole("group", { name: "Code" }).textContent).toContain('defaultValue="proof"');
    expect(seen().take.count).toBe(0);
  });
});
