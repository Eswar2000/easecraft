import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MotionProvider } from "./motion-provider.js";
import { Timeline } from "./timeline.js";
import type { TimelineSetup } from "./use-timeline.js";

const setup: TimelineSetup = ({ timeline }) => {
  timeline
    .label("enter", 0)
    .add("[data-timeline-target]", { duration: 120, opacity: [0, 1] }, "enter");

  return undefined;
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Timeline integration", () => {
  it("seeks a scoped timeline and restores existing styles when unmounted", () => {
    const view = render(
      <Timeline autoplay={false} setup={setup}>
        {({ seek }) => (
          <>
            <span data-timeline-target="" style={{ opacity: 0.8 }}>
              Target
            </span>
            <button
              onClick={() => {
                seek(120);
              }}
              type="button"
            >
              Complete
            </button>
          </>
        )}
      </Timeline>,
    );
    const target = view.getByText("Target");

    fireEvent.click(view.getByRole("button", { name: "Complete" }));

    expect(target.style.opacity).toBe("1");

    view.unmount();

    expect(target.style.opacity).toBe("0.8");
  });

  it("starts from the first step at once, and leaves later ones as they are", () => {
    const view = render(
      <Timeline
        setup={({ timeline }) => {
          timeline
            .add("[data-first]", { duration: 120, opacity: [0, 1] })
            .add("[data-second]", { duration: 120, opacity: [0, 1] });

          return undefined;
        }}
      >
        <span data-first="">First</span>
        <span data-second="">Second</span>
      </Timeline>,
    );

    expect(view.getByText("First").style.opacity).toBe("0");
    expect(view.getByText("Second").style.opacity).toBe("");
  });

  it("applies the completed state immediately under reduced motion", () => {
    const view = render(
      <MotionProvider reducedMotion="always">
        <Timeline setup={setup}>
          <span data-timeline-target="" style={{ opacity: 0.8 }}>
            Target
          </span>
        </Timeline>
      </MotionProvider>,
    );

    expect(view.getByText("Target").style.opacity).toBe("1");
  });

  it("completes autoplay, reverse and forward playback at their reduced-motion endpoints", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    const view = render(
      <MotionProvider>
        <Timeline setup={setup}>
          {({ play, reverse }) => (
            <>
              <span data-timeline-target="">Target</span>
              <button type="button" onClick={reverse}>
                Reverse
              </button>
              <button type="button" onClick={play}>
                Play
              </button>
            </>
          )}
        </Timeline>
      </MotionProvider>,
    );
    const target = view.getByText("Target");

    expect(target.style.opacity).toBe("1");
    fireEvent.click(view.getByRole("button", { name: "Reverse" }));
    expect(target.style.opacity).toBe("0");
    fireEvent.click(view.getByRole("button", { name: "Play" }));
    expect(target.style.opacity).toBe("1");
  });
});
