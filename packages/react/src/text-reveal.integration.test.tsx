import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MotionProvider } from "./motion-provider.js";
import { TextReveal } from "./text-reveal.js";

class ResizeObserverStub {
  disconnect() {
    return undefined;
  }

  observe() {
    return undefined;
  }

  unobserve() {
    return undefined;
  }
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve(), status: "loaded" },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "fonts");
});

describe("TextReveal integration", () => {
  it("keeps one accessible name and restores the original HTML on unmount", () => {
    const view = render(
      <TextReveal as="h2" duration={0} stagger={0}>
        Motion with purpose.
      </TextReveal>,
    );
    const heading = view.getByRole("heading", { name: "Motion with purpose." });
    const words = heading.querySelectorAll("[data-word]");

    expect(words).toHaveLength(3);
    expect(Array.from(words).every((word) => word.getAttribute("aria-hidden") === "true")).toBe(
      true,
    );

    view.unmount();

    expect(heading.innerHTML).toBe("Motion with purpose.");
  });

  it("keeps the letters of each word in one box, so lines only break between words", () => {
    const view = render(
      <TextReveal as="h2" duration={0} split="characters" stagger={0}>
        Motion with purpose.
      </TextReveal>,
    );
    const heading = view.getByRole("heading", { name: "Motion with purpose." });
    const words = Array.from(heading.querySelectorAll<HTMLElement>("[data-word]:not([data-char])"));

    expect(words.map((word) => word.textContent)).toEqual(["Motion", "with", "purpose."]);
    for (const word of words) {
      expect(word.style.display).toBe("inline-block");
      expect(word.getAttribute("aria-hidden")).toBe("true");
      expect(word.querySelectorAll("[data-char]")).toHaveLength(word.textContent.length);
    }

    view.unmount();

    expect(heading.innerHTML).toBe("Motion with purpose.");
  });

  it("does not duplicate split or accessible output in Strict Mode", () => {
    const view = render(
      <StrictMode>
        <TextReveal as="h2" duration={0} stagger={0}>
          Motion with purpose.
        </TextReveal>
      </StrictMode>,
    );
    const heading = view.getByRole("heading", { name: "Motion with purpose." });

    expect(heading.querySelectorAll("[data-word]")).toHaveLength(3);
    expect(view.getAllByRole("heading", { name: "Motion with purpose." })).toHaveLength(1);
  });

  it("notifies once per reduced reveal in Strict Mode and cancels pending work on unmount", async () => {
    const onComplete = vi.fn();
    const reveal = (text: string) => (
      <StrictMode>
        <MotionProvider reducedMotion="always">
          <TextReveal onComplete={onComplete}>{text}</TextReveal>
        </MotionProvider>
      </StrictMode>
    );
    const view = render(reveal("First"));

    expect(view.getByText("First").childElementCount).toBe(0);
    await Promise.resolve();
    expect(onComplete).toHaveBeenCalledTimes(1);

    view.rerender(reveal("Second"));
    await Promise.resolve();
    expect(onComplete).toHaveBeenCalledTimes(2);

    view.rerender(reveal("Cancelled"));
    view.unmount();
    await Promise.resolve();
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it("does not repeat completion when an inline callback updates its parent", async () => {
    const onComplete = vi.fn();

    function Parent() {
      const [done, setDone] = useState(false);
      return (
        <MotionProvider reducedMotion="always">
          <TextReveal
            onComplete={() => {
              onComplete();
              setDone(true);
            }}
          >
            Unchanged
          </TextReveal>
          <span>{done ? "Done" : "Waiting"}</span>
        </MotionProvider>
      );
    }

    const view = render(<Parent />);
    await view.findByText("Done");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])(
    "hydrates with system reduction %s before splitting text",
    async (matches) => {
      vi.stubGlobal("matchMedia", () => ({
        matches,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }));
      const reveal = <TextReveal as="h2">Motion with purpose.</TextReveal>;
      const container = document.createElement("div");
      container.innerHTML = renderToString(reveal);
      document.body.append(container);
      const inserted: Element[] = [];
      const observer = new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node instanceof Element) {
              inserted.push(node);
            }
          }
        }
      });
      observer.observe(container, { childList: true, subtree: true });

      const view = render(reveal, { container, hydrate: true });
      await Promise.resolve();
      observer.disconnect();
      const heading = view.getByRole("heading", { name: "Motion with purpose." });

      expect(heading.querySelectorAll("[data-word]")).toHaveLength(matches ? 0 : 3);
      if (matches) {
        expect(inserted).toHaveLength(0);
      }
    },
  );

  it("settles immediately when the system preference changes to reduced motion", async () => {
    let reducedMotion = false;
    const listeners = new Set<() => void>();
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return reducedMotion;
      },
      addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener),
    }));
    const onComplete = vi.fn();
    const view = render(
      <TextReveal as="h2" onComplete={onComplete}>
        Motion with purpose.
      </TextReveal>,
    );
    const heading = view.getByRole("heading", { name: "Motion with purpose." });

    expect(heading.querySelectorAll("[data-word]")).toHaveLength(3);
    act(() => {
      reducedMotion = true;
      listeners.forEach((listener) => {
        listener();
      });
    });

    expect(heading.textContent).toBe("Motion with purpose.");
    expect(heading.querySelectorAll("[data-word]")).toHaveLength(0);
    expect(heading.style.opacity).toBe("");
    await Promise.resolve();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
