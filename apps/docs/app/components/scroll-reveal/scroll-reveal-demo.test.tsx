// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ScrollRevealDemo } from "./scroll-reveal-demo";

const observers = new Set<Observer>();
const scrollIntoView = vi.fn();

/** jsdom has no layout, so the tests say what is in view. */
class Observer {
  readonly notify: IntersectionObserverCallback;
  readonly options: IntersectionObserverInit | undefined;
  target: Element | undefined;

  constructor(notify: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.notify = notify;
    this.options = options;
  }

  disconnect() {
    observers.delete(this);
  }

  observe(target: Element) {
    this.target = target;
    observers.add(this);
  }
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", Observer);
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  scrollIntoView.mockReset();
});

// These run the real ScrollReveal, so they also cover what it does with each setting.
function renderDemo() {
  const view = render(<ScrollRevealDemo />);
  const parts = [...view.container.querySelectorAll("[data-easecraft-scroll-reveal]")];
  return {
    parts,
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    reach: (part: Element | undefined) => {
      const entry = { intersectionRatio: 1, intersectionRect: part?.getBoundingClientRect() };
      act(() => {
        observers.forEach((observer) => {
          if (observer.target === part) {
            observer.notify(
              [{ ...entry, isIntersecting: true, target: part } as IntersectionObserverEntry],
              observer as unknown as IntersectionObserver,
            );
          }
        });
      });
    },
    states: () =>
      [...view.container.querySelectorAll<HTMLElement>("[data-easecraft-scroll-reveal]")].map(
        ({ dataset }) => dataset["easecraftScrollState"],
      ),
    view,
  };
}

const settings = () =>
  new Set(
    [...observers].map(({ options }) => JSON.stringify(options, ["rootMargin", "threshold"])),
  );

it("starts every part where the line and the mark are drawn", () => {
  const { parts, press, view } = renderDemo();
  const drawn = () => {
    const style = view.container.querySelector<HTMLElement>(".entrance-stage")?.style;
    return [style?.getPropertyValue("--line"), style?.getPropertyValue("--mark")];
  };
  expect(observers.size).toBe(parts.length);
  expect(settings()).toEqual(new Set(['{"rootMargin":"0px 0px -25% 0px","threshold":0.5}']));
  expect(drawn()).toEqual(["25%", "0.5"]);

  press("High");
  press("At the top");
  expect(observers.size).toBe(parts.length);
  expect(settings()).toEqual(new Set(['{"rootMargin":"0px 0px -40% 0px","threshold":0}']));
  expect(drawn()).toEqual(["40%", "0"]);
});

it("lets screen readers read every step while it waits, and hides nothing with reduced motion", () => {
  const { states, view } = renderDemo();
  const steps = () =>
    view.getAllByRole("heading", { level: 3 }).map(({ textContent }) => textContent);
  expect(new Set(states())).toEqual(new Set(["waiting"]));
  expect(steps()).toEqual(["1Wait for your cue.", "2Come a short way.", "3Take turns.", "4Stay."]);

  fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
  expect(new Set(states())).toEqual(new Set(["revealed"]));
  expect(observers.size).toBe(0);
  expect(view.getByText(/nothing waits/u)).toBeTruthy();
});

it("starts over at the title, with every part waiting again", () => {
  const { parts, press, reach, states, view } = renderDemo();
  reach(parts[0]);
  reach(parts[1]);
  expect(states().slice(0, 3)).toEqual(["revealing", "revealing", "waiting"]);

  press("Start over");
  expect(new Set(states())).toEqual(new Set(["waiting"]));
  expect(observers.size).toBe(parts.length);
  expect(document.activeElement).toBe(
    view.getByRole("heading", { name: "How to make an entrance" }),
  );
  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "instant" });
});
