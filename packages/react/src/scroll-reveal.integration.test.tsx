import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MotionProvider } from "./motion-provider.js";
import { ScrollReveal } from "./scroll-reveal.js";

let observerCallback: IntersectionObserverCallback | undefined;

class IntersectionObserverStub {
  readonly disconnect = vi.fn();
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();

  constructor(callback: IntersectionObserverCallback) {
    observerCallback = callback;
  }

  takeRecords() {
    return [];
  }
}

function intersect(element: Element, ratio: number) {
  const height = ratio * 100;
  observerCallback?.(
    [
      {
        boundingClientRect: new DOMRect(0, 100 - height, 100, 100),
        intersectionRatio: ratio,
        intersectionRect: new DOMRect(0, 100 - height, 100, height),
        isIntersecting: true,
        rootBounds: new DOMRect(0, 0, 100, 100),
        target: element,
        time: performance.now(),
      },
    ],
    {} as IntersectionObserver,
  );
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

afterEach(() => {
  cleanup();
  observerCallback = undefined;
  vi.unstubAllGlobals();
});

describe("ScrollReveal integration", () => {
  it("restores authored styles after a completed reveal", async () => {
    const view = render(
      <ScrollReveal
        data-testid="reveal"
        duration={0}
        style={{ opacity: 0.8, transform: "translateX(2px)" }}
        threshold={0.75}
      >
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");

    intersect(element, 0.01);
    expect(element.dataset["easecraftScrollState"]).toBe("waiting");
    intersect(element, 0.75);

    await waitFor(() => {
      expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    });
    expect(element.style.opacity).toBe("0.8");
    expect(element.style.transform).toBe("translateX(2px)");
  });

  it("restores authored styles when an in-flight reveal unmounts", async () => {
    const view = render(
      <ScrollReveal
        data-testid="reveal"
        duration={10_000}
        style={{ opacity: 0.8, transform: "translateX(2px)" }}
      >
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");

    intersect(element, 1);

    await waitFor(() => {
      expect(element.style.opacity).not.toBe("0.8");
    });

    view.unmount();

    await waitFor(() => {
      expect(element.style.opacity).toBe("0.8");
      expect(element.style.transform).toBe("translateX(2px)");
    });
  });

  it.each([0.01, 0.8])("settles immediately when motion is reduced at ratio %s", (ratio) => {
    const reveal = (reducedMotion: "always" | "never") => (
      <MotionProvider reducedMotion={reducedMotion}>
        <ScrollReveal duration={10_000} preset="rise" threshold={0.75}>
          Content
        </ScrollReveal>
      </MotionProvider>
    );
    const view = render(reveal("never"));
    const element = view.getByText("Content");
    intersect(element, ratio);
    expect(element.dataset["easecraftScrollState"]).toBe(ratio < 0.75 ? "waiting" : "revealing");

    view.rerender(reveal("always"));
    intersect(element, 1);
    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    expect(element.style.visibility).toBe("");
    expect(element.style.transform).toBe("");
  });
});
