import { act, cleanup, render } from "@testing-library/react";
import { StrictMode, useEffect, useLayoutEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultMotionTokens } from "easecraft-tokens";

import { MotionProvider, type ReducedMotionMode } from "./motion-provider.js";
import {
  useTimeline,
  type TimelineControls,
  type TimelineSetup,
  type UseTimelineOptions,
} from "./use-timeline.js";

const timelineModule = vi.hoisted(() => {
  interface TimelineMock {
    readonly add: ReturnType<typeof vi.fn>;
    readonly complete: ReturnType<typeof vi.fn>;
    readonly label: ReturnType<typeof vi.fn>;
    readonly pause: ReturnType<typeof vi.fn>;
    readonly play: ReturnType<typeof vi.fn>;
    readonly restart: ReturnType<typeof vi.fn>;
    readonly reverse: ReturnType<typeof vi.fn>;
    readonly seek: ReturnType<typeof vi.fn>;
  }

  const instances: { readonly options: unknown; readonly timeline: TimelineMock }[] = [];
  const createTimeline = vi.fn((options: unknown) => {
    const timeline: TimelineMock = {
      add: vi.fn(),
      complete: vi.fn(),
      label: vi.fn(),
      pause: vi.fn(),
      play: vi.fn(),
      restart: vi.fn(),
      reverse: vi.fn(),
      seek: vi.fn(),
    };

    instances.push({ options, timeline });
    return timeline;
  });

  return { createTimeline, instances };
});

vi.mock("animejs/timeline", () => ({ createTimeline: timelineModule.createTimeline }));

interface TimelineNodeProps {
  readonly onControls?: (controls: TimelineControls) => void;
  readonly options?: UseTimelineOptions;
  readonly setup: TimelineSetup;
}

function TimelineNode({ onControls, options, setup }: TimelineNodeProps) {
  const { controls, rootRef } = useTimeline(setup, options);

  useEffect(() => {
    onControls?.(controls);
  }, [controls, onControls]);

  return (
    <div data-testid="root" ref={rootRef}>
      <span data-step="first">First</span>
    </div>
  );
}

/** As the last component, it runs right before the browser paints. */
function BeforePaint({ run }: { readonly run: () => void }) {
  useLayoutEffect(run);

  return null;
}

interface HarnessProps extends TimelineNodeProps {
  readonly reducedMotion?: ReducedMotionMode;
}

function Harness({ reducedMotion = "never", ...props }: HarnessProps) {
  return (
    <MotionProvider reducedMotion={reducedMotion}>
      <TimelineNode {...props} />
    </MotionProvider>
  );
}

beforeEach(() => {
  timelineModule.instances.length = 0;
  timelineModule.createTimeline.mockClear();
});

afterEach(() => {
  cleanup();
});

describe("useTimeline", () => {
  it("creates a scoped timeline builder with tokens and named positions", async () => {
    const onComplete = vi.fn();
    const setupCleanup = vi.fn();
    const setup = vi.fn<TimelineSetup>((context) => {
      context.timeline
        .label("intro", 0)
        .add("[data-step='first']", { duration: 240, opacity: [0, 1] }, "intro");
      return setupCleanup;
    });
    const view = render(<Harness options={{ onComplete }} setup={setup} />);
    const root = view.getByTestId("root");
    const setupContext = setup.mock.calls[0]?.[0];
    const instance = timelineModule.instances[0];

    expect(timelineModule.createTimeline).toHaveBeenCalledTimes(1);
    expect(instance?.options).toMatchObject({ autoplay: true });
    expect(setupContext?.reducedMotion).toBe(false);
    expect(setupContext?.root).toBe(root);
    expect(setupContext?.scope.root).toBe(root);
    expect(setupContext?.tokens).toEqual(defaultMotionTokens);
    expect(instance?.timeline.label).toHaveBeenCalledWith("intro", 0);
    expect(instance?.timeline.add).toHaveBeenCalledWith(
      "[data-step='first']",
      { duration: 240, opacity: [0, 1] },
      "intro",
    );
    const timelineOptions = instance?.options as { readonly onComplete?: () => void };
    expect(timelineOptions.onComplete).toBeTypeOf("function");
    timelineOptions.onComplete?.();
    await Promise.resolve();
    expect(onComplete).toHaveBeenCalledTimes(1);

    view.unmount();

    expect(setupCleanup).toHaveBeenCalledTimes(1);
  });

  it("creates the timeline before the browser paints", () => {
    let timelinesBeforePaint = 0;

    render(
      <>
        <Harness setup={() => undefined} />
        <BeforePaint
          run={() => {
            timelinesBeforePaint = timelineModule.instances.length;
          }}
        />
      </>,
    );

    expect(timelinesBeforePaint).toBe(1);
  });

  it("exposes stable controls that operate on the current timeline", () => {
    let controls: TimelineControls | undefined;
    const setup: TimelineSetup = () => undefined;
    const view = render(
      <Harness
        onControls={(nextControls) => {
          controls = nextControls;
        }}
        setup={setup}
      />,
    );
    const initialControls = controls;
    const timeline = timelineModule.instances[0]?.timeline;

    act(() => {
      controls?.pause();
      controls?.play();
      controls?.restart();
      controls?.reverse();
      controls?.seek(180);
    });

    expect(timeline?.pause).toHaveBeenCalledTimes(1);
    expect(timeline?.play).toHaveBeenCalledTimes(1);
    expect(timeline?.restart).toHaveBeenCalledTimes(1);
    expect(timeline?.reverse).toHaveBeenCalledTimes(1);
    expect(timeline?.seek).toHaveBeenCalledWith(180);

    view.rerender(
      <Harness
        onControls={(nextControls) => {
          controls = nextControls;
        }}
        setup={setup}
      />,
    );
    expect(controls).toBe(initialControls);
  });

  it("rejects invalid seek times", () => {
    let controls: TimelineControls | undefined;

    render(
      <Harness
        onControls={(nextControls) => {
          controls = nextControls;
        }}
        setup={() => undefined}
      />,
    );

    expect(() => controls?.seek(-1)).toThrow(
      "Timeline seek time must be a finite, non-negative number.",
    );
    expect(() => controls?.seek(Number.NaN)).toThrow(
      "Timeline seek time must be a finite, non-negative number.",
    );
  });

  it("completes autoplay and playback commands immediately under reduced motion", () => {
    let controls: TimelineControls | undefined;

    render(
      <Harness
        onControls={(nextControls) => {
          controls = nextControls;
        }}
        reducedMotion="always"
        setup={() => undefined}
      />,
    );
    const timeline = timelineModule.instances[0]?.timeline;

    expect(timelineModule.instances[0]?.options).toMatchObject({ autoplay: false });
    expect(timeline?.complete).toHaveBeenCalledTimes(1);

    act(() => {
      controls?.play();
      controls?.restart();
      controls?.reverse();
    });

    expect(timeline?.play).not.toHaveBeenCalled();
    expect(timeline?.restart).toHaveBeenCalledTimes(1);
    expect(timeline?.reverse).toHaveBeenCalledTimes(1);
    expect(timeline?.complete).toHaveBeenCalledTimes(4);
  });

  it("waits for an explicit play when reduced motion and autoplay are disabled", () => {
    let controls: TimelineControls | undefined;

    render(
      <Harness
        onControls={(nextControls) => {
          controls = nextControls;
        }}
        options={{ autoplay: false }}
        reducedMotion="always"
        setup={() => undefined}
      />,
    );
    const timeline = timelineModule.instances[0]?.timeline;

    expect(timeline?.complete).not.toHaveBeenCalled();

    act(() => {
      controls?.play();
    });

    expect(timeline?.complete).toHaveBeenCalledTimes(1);
  });

  it("reverts the prior scope before changed setup runs", () => {
    const firstCleanup = vi.fn();
    const secondCleanup = vi.fn();
    const firstSetup = vi.fn<TimelineSetup>(() => firstCleanup);
    const secondSetup = vi.fn<TimelineSetup>(() => secondCleanup);
    const view = render(<Harness setup={firstSetup} />);

    view.rerender(<Harness setup={secondSetup} />);

    expect(firstCleanup).toHaveBeenCalledTimes(1);
    expect(secondSetup).toHaveBeenCalledTimes(1);
    expect(timelineModule.instances).toHaveLength(2);

    view.unmount();
    expect(secondCleanup).toHaveBeenCalledTimes(1);
  });

  it("runs on with a new callback, and calls the latest one when it is done", async () => {
    const first = vi.fn();
    const latest = vi.fn();
    const setup: TimelineSetup = () => undefined;
    const view = render(<Harness options={{ onComplete: first }} setup={setup} />);

    view.rerender(<Harness options={{ onComplete: latest }} setup={setup} />);
    const options = timelineModule.instances[0]?.options as { readonly onComplete?: () => void };
    options.onComplete?.();
    await Promise.resolve();

    expect(timelineModule.instances).toHaveLength(1);
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
  });

  it("ignores completion from a stale timeline after setup changes", async () => {
    const onComplete = vi.fn();
    const firstSetup: TimelineSetup = () => undefined;
    const secondSetup: TimelineSetup = () => undefined;
    const view = render(<Harness options={{ onComplete }} setup={firstSetup} />);
    const firstOptions = timelineModule.instances[0]?.options as {
      readonly onComplete?: () => void;
    };

    view.rerender(<Harness options={{ onComplete }} setup={secondSetup} />);
    firstOptions.onComplete?.();
    await Promise.resolve();

    expect(onComplete).not.toHaveBeenCalled();

    const secondOptions = timelineModule.instances[1]?.options as {
      readonly onComplete?: () => void;
    };
    secondOptions.onComplete?.();
    await Promise.resolve();

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("reports reduced-motion completion once in Strict Mode", async () => {
    const onComplete = vi.fn();
    const setup: TimelineSetup = () => undefined;

    render(
      <StrictMode>
        <Harness options={{ onComplete }} reducedMotion="always" setup={setup} />
      </StrictMode>,
    );
    const firstOptions = timelineModule.instances[0]?.options as {
      readonly onComplete?: () => void;
    };
    const secondOptions = timelineModule.instances[1]?.options as {
      readonly onComplete?: () => void;
    };

    firstOptions.onComplete?.();
    secondOptions.onComplete?.();
    await Promise.resolve();

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("pairs every Strict Mode setup with cleanup", () => {
    const setupCleanup = vi.fn();
    const setup = vi.fn<TimelineSetup>(() => setupCleanup);
    const view = render(
      <StrictMode>
        <Harness setup={setup} />
      </StrictMode>,
    );

    expect(setup).toHaveBeenCalledTimes(2);
    expect(setupCleanup).toHaveBeenCalledTimes(1);

    view.unmount();
    expect(setupCleanup).toHaveBeenCalledTimes(2);
  });

  it("does not create a timeline during server rendering", () => {
    const setup = vi.fn<TimelineSetup>();

    expect(renderToString(<TimelineNode setup={setup} />)).toContain("<div");
    expect(setup).not.toHaveBeenCalled();
    expect(timelineModule.createTimeline).not.toHaveBeenCalled();
  });
});
