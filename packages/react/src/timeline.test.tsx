import { cleanup, createEvent, fireEvent, render } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultMotionTokens } from "easecraft-tokens";
import { Timeline } from "./timeline.js";
import type { TimelineControls, TimelineSetup, TimelineSetupContext } from "./use-timeline.js";
import type { AnimeTargetElement } from "./use-anime.js";

const useTimelineMock = vi.hoisted(() => vi.fn());

vi.mock("./use-timeline.js", () => ({ useTimeline: useTimelineMock }));

function createControls(): TimelineControls {
  return {
    pause: vi.fn(),
    play: vi.fn(),
    restart: vi.fn(),
    reverse: vi.fn(),
    seek: vi.fn(),
  };
}

beforeEach(() => {
  useTimelineMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("Timeline", () => {
  it("renders a polymorphic root with native props, static children, and merged refs", () => {
    const controls = createControls();
    const ownedRef = { current: null as AnimeTargetElement | null };
    const forwardedRef = createRef<HTMLElement>();
    const setup: TimelineSetup<AnimeTargetElement> = () => undefined;

    useTimelineMock.mockReturnValue({ controls, rootRef: ownedRef });

    const view = render(
      <Timeline
        aria-label="Launch sequence"
        as="section"
        className="sequence"
        ref={forwardedRef}
        setup={setup}
      >
        <h2>Launch</h2>
      </Timeline>,
    );
    const root = view.getByRole("region", { name: "Launch sequence" });

    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe("sequence");
    expect(view.getByRole("heading", { name: "Launch" })).toBeTruthy();
    expect(ownedRef.current).toBe(root);
    expect(forwardedRef.current).toBe(root);
  });

  it("forwards options and runs setup only for the current host element", () => {
    const controls = createControls();
    const ownedRef = { current: null as AnimeTargetElement | null };
    const onComplete = vi.fn();
    const setupCleanup = vi.fn();
    const setup = vi.fn<TimelineSetup<AnimeTargetElement>>(() => setupCleanup);

    useTimelineMock.mockReturnValue({ controls, rootRef: ownedRef });

    const view = render(
      <Timeline as="article" autoplay={false} onComplete={onComplete} setup={setup} />,
    );
    const root = view.container.firstElementChild as HTMLElement;
    const [wrappedSetup, options] = useTimelineMock.mock.calls[0] as [
      TimelineSetup<AnimeTargetElement>,
      { readonly autoplay: boolean; readonly onComplete: () => void },
    ];
    const context = {
      reducedMotion: false,
      root,
      scope: { root },
      timeline: { add: vi.fn(), label: vi.fn() },
      tokens: defaultMotionTokens,
    } as unknown as TimelineSetupContext<AnimeTargetElement>;

    expect(options).toEqual({ autoplay: false, onComplete });
    expect(wrappedSetup(context)).toBe(setupCleanup);
    expect(setup).toHaveBeenCalledWith(context);

    setup.mockClear();
    expect(wrappedSetup({ ...context, root: document.createElement("div") })).toBeUndefined();
    expect(setup).not.toHaveBeenCalled();
  });

  it("provides playback controls to render-prop children", () => {
    const controls = createControls();

    useTimelineMock.mockReturnValue({
      controls,
      rootRef: { current: null as AnimeTargetElement | null },
    });

    const view = render(
      <Timeline setup={() => undefined}>
        {(timelineControls) => (
          <>
            <button onClick={timelineControls.play} type="button">
              Play
            </button>
            <button onClick={timelineControls.pause} type="button">
              Pause
            </button>
            <button
              onClick={() => {
                timelineControls.seek(320);
              }}
              type="button"
            >
              Seek
            </button>
          </>
        )}
      </Timeline>,
    );

    fireEvent(view.getByRole("button", { name: "Play" }), createEvent.click(document.body));
    fireEvent.click(view.getByRole("button", { name: "Pause" }));
    fireEvent.click(view.getByRole("button", { name: "Seek" }));

    expect(controls.play).toHaveBeenCalledTimes(1);
    expect(controls.pause).toHaveBeenCalledTimes(1);
    expect(controls.seek).toHaveBeenCalledWith(320);
  });
});
