import { createRef, StrictMode, useLayoutEffect } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { animateMock, createScopeMock, scopeAddMock, scopeRevertMock } = vi.hoisted(() => ({
  animateMock: vi.fn(),
  createScopeMock: vi.fn(),
  scopeAddMock: vi.fn(),
  scopeRevertMock: vi.fn(),
}));

vi.mock("animejs/animation", async (importOriginal) => {
  const animationModule = await importOriginal<typeof import("animejs/animation")>();

  return { ...animationModule, animate: animateMock };
});

vi.mock("animejs/scope", () => ({
  createScope: createScopeMock,
}));

import { MotionProvider } from "./motion-provider.js";
import { ScrollReveal } from "./scroll-reveal.js";

interface AnimationParameters {
  onComplete?: () => void;
}

const observers: IntersectionObserverStub[] = [];

class IntersectionObserverStub implements IntersectionObserver {
  readonly callback: IntersectionObserverCallback;
  readonly disconnect = vi.fn();
  readonly observe = vi.fn();
  readonly options: IntersectionObserverInit;
  readonly root: Element | Document | null;
  readonly rootMargin: string;
  readonly scrollMargin = "0px";
  readonly thresholds: readonly number[];
  readonly unobserve = vi.fn();

  constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
    this.callback = callback;
    this.options = options;
    this.root = options.root ?? null;
    this.rootMargin = options.rootMargin ?? "0px";
    this.thresholds = Array.isArray(options.threshold)
      ? options.threshold
      : [options.threshold ?? 0];
    observers.push(this);
  }

  takeRecords() {
    return [];
  }
}

function getObserver(index = 0) {
  const observer = observers[index];
  if (!observer) {
    throw new Error(`Expected observer ${index.toString()}`);
  }
  return observer;
}

function entry(
  target: Element,
  ratio: number,
  isIntersecting = ratio > 0,
): IntersectionObserverEntry {
  const height = 100 * ratio;
  const top = isIntersecting ? 100 - height : 110;
  return {
    boundingClientRect: new DOMRect(0, top, 100, 100),
    intersectionRatio: ratio,
    intersectionRect: isIntersecting ? new DOMRect(0, top, 100, height) : new DOMRect(),
    isIntersecting,
    rootBounds: new DOMRect(0, 0, 100, 100),
    target,
    time: performance.now(),
  };
}

function notify(observer: IntersectionObserverStub, ...entries: IntersectionObserverEntry[]) {
  act(() => {
    observer.callback(entries, observer);
  });
}

function completeAnimation(index: number) {
  const parameters = animateMock.mock.calls[index]?.[1] as AnimationParameters;

  act(() => {
    parameters.onComplete?.();
  });
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
  scopeAddMock.mockImplementation((setup: () => void) => {
    setup();
  });
  createScopeMock.mockReturnValue({ add: scopeAddMock, revert: scopeRevertMock });
});

afterEach(() => {
  cleanup();
  observers.length = 0;
  vi.unstubAllGlobals();
  animateMock.mockReset();
  createScopeMock.mockReset();
  scopeAddMock.mockReset();
  scopeRevertMock.mockReset();
});

/** As the last component, it runs right before the browser paints. */
function BeforePaint({ run }: { readonly run: () => void }) {
  useLayoutEffect(run);

  return null;
}

describe("ScrollReveal", () => {
  it("hides waiting content before the browser paints it", () => {
    let opacityBeforePaint = "";

    render(
      <>
        <ScrollReveal id="reveal">Content</ScrollReveal>
        <BeforePaint
          run={() => {
            opacityBeforePaint = document.getElementById("reveal")?.style.opacity ?? "";
          }}
        />
      </>,
    );

    expect(opacityBeforePaint).toBe("0");
  });

  it("waits on partial initial intersections and starts once at the exact threshold", () => {
    const onReveal = vi.fn();
    const view = render(
      <ScrollReveal threshold={0.75} onReveal={onReveal}>
        Content
      </ScrollReveal>,
    );
    const element = view.getByText("Content");
    const observer = getObserver();

    notify(observer, entry(element, 0.01));
    notify(observer, entry(element, 0.749));
    expect(element.dataset["easecraftScrollState"]).toBe("waiting");
    expect(element.style.opacity).toBe("0");
    expect(animateMock).not.toHaveBeenCalled();
    expect(observer.disconnect).not.toHaveBeenCalled();

    notify(observer, entry(element, 0.75));
    expect(element.dataset["easecraftScrollState"]).toBe("revealing");
    notify(observer, entry(element, 0.95));
    expect(onReveal).not.toHaveBeenCalled();
    completeAnimation(0);
    notify(observer, entry(element, 0), entry(element, 1));
    expect(animateMock).toHaveBeenCalledOnce();
    expect(onReveal).toHaveBeenCalledOnce();
    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
  });

  it.each([
    { threshold: 0, ratio: 0 },
    { threshold: [], ratio: 0 },
    { threshold: 0.75, ratio: 0.9 },
    { threshold: 1, ratio: 1 },
  ])(
    "requires intersection at threshold $threshold and accepts ratio $ratio",
    ({ threshold, ratio }) => {
      const view = render(<ScrollReveal threshold={threshold}>Content</ScrollReveal>);
      const element = view.getByText("Content");
      const observer = getObserver();
      notify(observer, entry(element, 0, false));
      if (threshold === 1) {
        notify(observer, entry(element, 0.999));
      }
      expect(animateMock).not.toHaveBeenCalled();

      notify(observer, entry(element, ratio, true));
      expect(animateMock).toHaveBeenCalledOnce();
    },
  );

  it("uses the lowest normalized array threshold without restarting on equivalent options", () => {
    const view = render(<ScrollReveal threshold={[0.9, 0.4, 0.4]}>Content</ScrollReveal>);
    const element = view.getByText("Content");
    const observer = getObserver();
    notify(observer, entry(element, 0.39));
    expect(animateMock).not.toHaveBeenCalled();
    notify(observer, entry(element, 0.4), entry(element, 0.9));
    completeAnimation(0);

    view.rerender(<ScrollReveal threshold={[0.4, 0.9]}>Content</ScrollReveal>);
    expect(observers).toHaveLength(1);
    expect(animateMock).toHaveBeenCalledOnce();
    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
  });

  it("processes batched crossings for the observed element without revealing other targets", () => {
    const view = render(
      <>
        <ScrollReveal threshold={0.75}>First</ScrollReveal>
        <ScrollReveal threshold={0.75}>Second</ScrollReveal>
      </>,
    );
    const first = view.getByText("First");
    const second = view.getByText("Second");
    notify(getObserver(), entry(second, 1), entry(first, 0.1), entry(first, 0.8));
    notify(getObserver(1), entry(first, 1));
    expect(first.dataset["easecraftScrollState"]).toBe("revealing");
    expect(second.dataset["easecraftScrollState"]).toBe("waiting");
    expect(animateMock).toHaveBeenCalledOnce();
    notify(getObserver(1), entry(second, 0.85));
    expect(second.dataset["easecraftScrollState"]).toBe("revealing");
    expect(animateMock).toHaveBeenCalledTimes(2);
  });

  it("observes a hidden enhanced element with normalized viewport options", () => {
    const view = render(
      <ScrollReveal
        data-testid="reveal"
        rootMargin="0px 0px -20% 0px"
        threshold={[-1, 0.5, 2, 0.5]}
      >
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");
    const observer = observers[0];

    expect(observer?.observe).toHaveBeenCalledWith(element);
    expect(observer?.options).toEqual({
      root: null,
      rootMargin: "0px 0px -20% 0px",
      threshold: [0, 0.5, 1],
    });
    expect(element.dataset["easecraftScrollState"]).toBe("waiting");
    expect(element.style.opacity).toBe("0");
    expect(animateMock).not.toHaveBeenCalled();
  });

  it("reveals once with token values, callbacks, and observer cleanup", () => {
    const onReveal = vi.fn();
    const onVisibilityChange = vi.fn();
    const view = render(
      <ScrollReveal
        data-testid="reveal"
        delay={40}
        distance="large"
        duration="slow"
        easing="emphasized"
        onReveal={onReveal}
        onVisibilityChange={onVisibilityChange}
      >
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");
    const observer = getObserver();
    notify(observer, entry(element, 0.14));
    expect(animateMock).not.toHaveBeenCalled();
    notify(observer, entry(element, 0.15));

    expect(element.dataset["easecraftScrollState"]).toBe("revealing");
    const animationParameters = animateMock.mock.calls[0]?.[1] as AnimationParameters;

    expect(animationParameters.onComplete).toBeTypeOf("function");
    expect(animateMock).toHaveBeenCalledWith(element, {
      delay: 40,
      duration: 600,
      ease: "out(5)",
      onComplete: animationParameters.onComplete,
      opacity: [0, 1],
      y: [24, 0],
    });

    completeAnimation(0);

    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    expect(element.style.opacity).toBe("");
    expect(element.style.transform).toBe("");
    expect(onVisibilityChange).toHaveBeenCalledWith(true);
    expect(onReveal).toHaveBeenCalledOnce();
    expect(observer.disconnect).toHaveBeenCalledOnce();
  });

  it("keeps observation stable while using the latest callback identities", () => {
    const firstOnReveal = vi.fn();
    const firstOnVisibilityChange = vi.fn();
    const latestOnReveal = vi.fn();
    const latestOnVisibilityChange = vi.fn();
    const view = render(
      <ScrollReveal
        data-testid="reveal"
        onReveal={firstOnReveal}
        onVisibilityChange={firstOnVisibilityChange}
      >
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");
    const observer = getObserver();

    view.rerender(
      <ScrollReveal
        data-testid="reveal"
        onReveal={latestOnReveal}
        onVisibilityChange={latestOnVisibilityChange}
      >
        Content
      </ScrollReveal>,
    );

    expect(observers).toHaveLength(1);
    expect(observer.disconnect).not.toHaveBeenCalled();

    notify(observer, entry(element, 1));
    completeAnimation(0);

    expect(firstOnVisibilityChange).not.toHaveBeenCalled();
    expect(firstOnReveal).not.toHaveBeenCalled();
    expect(latestOnVisibilityChange).toHaveBeenCalledWith(true);
    expect(latestOnReveal).toHaveBeenCalledOnce();
  });

  it("rearms on exit and requires the threshold again on each repeat", () => {
    const onVisibilityChange = vi.fn();
    const view = render(
      <ScrollReveal
        data-testid="reveal"
        onVisibilityChange={onVisibilityChange}
        once={false}
        threshold={0.75}
      >
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");
    const observer = getObserver();

    expect(observer.thresholds).toEqual([0, 0.75]);
    notify(observer, entry(element, 0.01));
    expect(animateMock).not.toHaveBeenCalled();
    notify(observer, entry(element, 0.8));
    notify(observer, entry(element, 0.68));
    expect(element.dataset["easecraftScrollState"]).toBe("revealing");
    completeAnimation(0);
    notify(observer, entry(element, 0.6), entry(element, 1));
    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    expect(animateMock).toHaveBeenCalledOnce();
    notify(observer, entry(element, 0));

    expect(element.dataset["easecraftScrollState"]).toBe("waiting");
    expect(element.style.opacity).toBe("0");
    expect(onVisibilityChange).toHaveBeenNthCalledWith(1, true);
    expect(onVisibilityChange).toHaveBeenNthCalledWith(2, false);
    expect(observer.disconnect).not.toHaveBeenCalled();

    notify(observer, entry(element, 0.05));
    expect(animateMock).toHaveBeenCalledOnce();
    notify(observer, entry(element, 0.75));
    expect(animateMock).toHaveBeenCalledTimes(2);
    completeAnimation(1);
    expect(onVisibilityChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("keeps repeat entry motion from translating a barely intersecting target out of view", () => {
    const view = render(
      <ScrollReveal once={false} threshold={[0.5, 0.01]}>
        Content
      </ScrollReveal>,
    );
    const element = view.getByText("Content");
    const observer = getObserver();
    const first = entry(element, 0.02);

    expect(observer.thresholds).toEqual([0, 0.01, 0.5]);
    notify(observer, first);
    expect(animateMock.mock.calls[0]?.[1]).toMatchObject({ y: [first.intersectionRect.height, 0] });
    notify(observer, entry(element, 0, true));
    completeAnimation(0);
    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    expect(animateMock).toHaveBeenCalledOnce();
  });

  it("ignores stale completion after a repeated reveal is interrupted", () => {
    const onReveal = vi.fn();
    const view = render(
      <ScrollReveal data-testid="reveal" onReveal={onReveal} once={false}>
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");
    const observer = getObserver();

    notify(observer, entry(element, 1));
    const staleComplete = (animateMock.mock.calls[0]?.[1] as AnimationParameters).onComplete;
    notify(observer, entry(element, 0));

    act(() => {
      staleComplete?.();
    });

    expect(element.dataset["easecraftScrollState"]).toBe("waiting");
    expect(onReveal).not.toHaveBeenCalled();
  });

  it("ignores notifications from replaced observers and follows the new threshold and host", () => {
    const root = document.createElement("div");
    document.body.append(root);
    const view = render(
      <ScrollReveal observerRoot={root} threshold={0.2}>
        Content
      </ScrollReveal>,
      { container: root },
    );
    const first = getObserver();
    const element = view.getByText("Content");
    view.rerender(
      <ScrollReveal observerRoot={root} threshold={0.8}>
        Content
      </ScrollReveal>,
    );
    const second = getObserver(1);
    expect(first.disconnect).toHaveBeenCalledOnce();
    notify(first, entry(element, 1));
    notify(second, entry(element, 0.4));
    expect(animateMock).not.toHaveBeenCalled();

    view.rerender(
      <ScrollReveal as="article" observerRoot={root} threshold={0.8}>
        Content
      </ScrollReveal>,
    );
    const article = view.getByRole("article");
    const third = getObserver(2);
    expect(second.disconnect).toHaveBeenCalledOnce();
    expect(third.observe).toHaveBeenCalledWith(article);
    expect(third.root).toBe(root);
    notify(third, entry(article, 0.8));
    expect(animateMock).toHaveBeenCalledOnce();
  });

  it("ignores queued entries after Strict Mode cleanup and after unmount", () => {
    const view = render(
      <StrictMode>
        <ScrollReveal threshold={0.75}>Content</ScrollReveal>
      </StrictMode>,
    );
    const element = view.getByText("Content");
    const discarded = getObserver();
    const current = getObserver(1);
    expect(discarded.disconnect).toHaveBeenCalledOnce();
    notify(discarded, entry(element, 1));
    expect(animateMock).not.toHaveBeenCalled();
    view.unmount();
    expect(current.disconnect).toHaveBeenCalledOnce();
    notify(current, entry(element, 1));
    expect(animateMock).not.toHaveBeenCalled();
    expect(element.style.opacity).toBe("");
  });

  it("waits within reach of the keyboard and screen readers with rise, and then only moves", () => {
    const view = render(<ScrollReveal preset="rise">Content</ScrollReveal>);
    const element = view.getByText("Content");

    expect(element.style.opacity).toBe("0");
    expect(element.style.visibility).toBe("");

    notify(getObserver(), entry(element, 1));
    expect(element.style.opacity).toBe("");
    expect(animateMock.mock.calls[0]?.[1]).not.toHaveProperty("opacity");
  });

  it.each([
    { ratio: 0.05, state: "waiting" },
    { ratio: 1, state: "revealing" },
  ])("shows content that gets the focus at once while it is $state", ({ ratio, state }) => {
    const onReveal = vi.fn();
    const onVisibilityChange = vi.fn();
    const view = render(
      <ScrollReveal
        data-testid="reveal"
        delay={1000}
        onReveal={onReveal}
        onVisibilityChange={onVisibilityChange}
      >
        <button type="button">Open</button>
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");
    const observer = getObserver();
    notify(observer, entry(element, ratio));
    expect(element.dataset["easecraftScrollState"]).toBe(state);

    act(() => {
      view.getByRole("button").focus();
    });
    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    expect(element.style.opacity).toBe("");
    expect(observer.disconnect).toHaveBeenCalledOnce();

    animateMock.mock.calls.forEach((_, index) => {
      completeAnimation(index);
    });
    notify(observer, entry(element, 1));
    expect(onReveal).toHaveBeenCalledOnce();
    expect(onVisibilityChange.mock.calls).toEqual([[true]]);
  });

  it("never hides the focus in repeat mode, and waits again once it is elsewhere", () => {
    const onVisibilityChange = vi.fn();
    const view = render(
      <>
        <ScrollReveal data-testid="reveal" onVisibilityChange={onVisibilityChange} once={false}>
          <button type="button">Inside</button>
        </ScrollReveal>
        <button type="button">Outside</button>
      </>,
    );
    const element = view.getByTestId("reveal");
    const observer = getObserver();

    act(() => {
      view.getByRole("button", { name: "Inside" }).focus();
    });
    notify(observer, entry(element, 1), entry(element, 0));
    expect(element.style.opacity).toBe("");
    notify(observer, entry(element, 1));
    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    expect(animateMock).not.toHaveBeenCalled();
    expect(onVisibilityChange.mock.calls).toEqual([[true], [false], [true]]);

    act(() => {
      view.getByRole("button", { name: "Outside" }).focus();
    });
    notify(observer, entry(element, 0));
    expect(element.dataset["easecraftScrollState"]).toBe("waiting");
    expect(element.style.opacity).toBe("0");
    notify(observer, entry(element, 1));
    expect(animateMock).toHaveBeenCalledOnce();
  });

  it("leaves content visible that already had the focus before the page hydrated", () => {
    const reveal = (
      <ScrollReveal data-testid="reveal">
        <button type="button">Open</button>
      </ScrollReveal>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(reveal);
    document.body.append(container);
    container.querySelector("button")?.focus();
    const view = render(reveal, { container, hydrate: true });

    expect(view.getByTestId("reveal").dataset["easecraftScrollState"]).toBe("revealed");
    expect(view.getByTestId("reveal").style.opacity).toBe("");
  });

  it("stays visible without an observer implementation", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const view = render(<ScrollReveal data-testid="reveal">Content</ScrollReveal>);
    const element = view.getByTestId("reveal");

    expect(element.dataset["easecraftScrollState"]).toBe("visible");
    expect(element.style.opacity).toBe("");
    expect(observers).toHaveLength(0);
    expect(animateMock).not.toHaveBeenCalled();
  });

  it("stays immediately visible under reduced motion", () => {
    const view = render(
      <MotionProvider reducedMotion="always">
        <ScrollReveal data-testid="reveal">Content</ScrollReveal>
      </MotionProvider>,
    );
    const element = view.getByTestId("reveal");

    expect(element.dataset["easecraftScrollState"]).toBe("revealed");
    expect(element.style.opacity).toBe("");
    expect(observers).toHaveLength(0);
    expect(animateMock).not.toHaveBeenCalled();
  });

  it("does not start observing during hydration when the system already requests reduction", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    const reveal = <ScrollReveal threshold={1}>Content</ScrollReveal>;
    const container = document.createElement("div");
    container.innerHTML = renderToString(reveal);
    document.body.append(container);
    const view = render(reveal, { container, hydrate: true });

    expect(view.getByText("Content").dataset["easecraftScrollState"]).toBe("revealed");
    expect(observers).toHaveLength(0);
    expect(animateMock).not.toHaveBeenCalled();
  });

  it("disconnects and restores authored styles on unmount", () => {
    const view = render(
      <ScrollReveal data-testid="reveal" style={{ opacity: 0.8, transform: "translateX(2px)" }}>
        Content
      </ScrollReveal>,
    );
    const element = view.getByTestId("reveal");
    const observer = observers[0];

    view.unmount();

    expect(observer?.disconnect).toHaveBeenCalledOnce();
    expect(element.style.opacity).toBe("0.8");
    expect(element.style.transform).toBe("translateX(2px)");
  });

  it("renders the requested host and forwards its ref", () => {
    const sectionRef = createRef<HTMLElement>();
    const view = render(
      <ScrollReveal as="section" className="reveal" ref={sectionRef}>
        Content
      </ScrollReveal>,
    );

    expect(sectionRef.current).toBe(view.container.firstElementChild);
    expect(sectionRef.current?.className).toBe("reveal");
  });

  it("renders visible semantic content on the server", () => {
    const html = renderToString(
      <ScrollReveal as="article">Readable without JavaScript</ScrollReveal>,
    );

    expect(html).toContain("<article");
    expect(html).toContain("Readable without JavaScript");
    expect(html).toContain('data-easecraft-scroll-state="visible"');
    expect(html).not.toContain("opacity:0");
    expect(animateMock).not.toHaveBeenCalled();
  });
});
