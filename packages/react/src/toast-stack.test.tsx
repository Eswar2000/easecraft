import { renderToString } from "react-dom/server";
import { useState } from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { animateMock, scopeAddMock, scopeRevertMock } = vi.hoisted(() => ({
  animateMock: vi.fn(),
  scopeAddMock: vi.fn(),
  scopeRevertMock: vi.fn(),
}));

vi.mock("animejs/animation", async (importOriginal) => {
  const animationModule = await importOriginal<typeof import("animejs/animation")>();

  return { ...animationModule, animate: animateMock };
});

vi.mock("animejs/scope", () => ({
  createScope: vi.fn(() => ({ add: scopeAddMock, revert: scopeRevertMock })),
}));

import { MotionProvider } from "./motion-provider.js";
import { ToastStack, type ToastStackDismissReason, type ToastStackItem } from "./toast-stack.js";

interface AnimationParameters {
  onComplete?: () => void;
}

const notifications = [
  { description: "Package output is ready.", id: "build", title: "Build complete" },
  {
    description: "Keyboard checks need attention.",
    id: "review",
    priority: "assertive",
    title: "Review required",
  },
  { description: "Preview is available.", id: "preview", title: "Preview published" },
] satisfies readonly ToastStackItem[];

function getContentAnimations(): AnimationParameters[] {
  return animateMock.mock.calls
    .filter(([target]) =>
      target instanceof HTMLElement ? target.hasAttribute("data-easecraft-toast-content") : false,
    )
    .map(([, parameters]) => parameters as AnimationParameters);
}

function completeContentAnimation(index: number) {
  act(() => {
    getContentAnimations()[index]?.onComplete?.();
  });
}

function getToast(id: string): HTMLElement {
  const toast = document.querySelector<HTMLElement>(`[data-easecraft-toast-id="string:${id}"]`);

  if (!toast) {
    throw new Error(`Expected a toast with id ${id}`);
  }

  return toast;
}

/** Puts every toast 70 pixels below the one before it, as a browser does. */
function stackToasts() {
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    const toasts = [...document.querySelectorAll("[data-easecraft-toast]")];

    return Math.max(0, toasts.indexOf(this)) * 70;
  });
}

/** Which toasts were sent on their way, and how far from their place they start. */
function getMoves(): (readonly [string | undefined, string | undefined])[] {
  return animateMock.mock.calls
    .filter(([, motion]) => Object.hasOwn(motion as object, "translate"))
    .map(([toast, motion]) => [
      (toast as HTMLElement).dataset["easecraftToastId"]?.replace("string:", ""),
      (motion as { translate: string[] }).translate[0],
    ]);
}

function wait(milliseconds: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

/** Every click is a mouse click to jsdom, so it has to be told when focus is visible. */
function focusWith(device: "keyboard" | "mouse", element: HTMLElement | null | undefined) {
  if (!element) {
    throw new Error("Expected an element to focus");
  }

  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector) {
    return selector === ":focus-visible" ? device === "keyboard" : this.closest(selector) === this;
  });
  act(() => {
    element.focus();
  });
  return element;
}

/** As in a browser, the focus moves to a button before it is clicked. */
function press(button: HTMLElement | undefined, device: "keyboard" | "mouse") {
  fireEvent.click(focusWith(device, button));
}

function ControlledToastHarness({
  duration = 5000,
  limit = 2,
  onDismiss,
  onPauseChange,
}: {
  duration?: number;
  limit?: number;
  onDismiss?: (id: string, reason: ToastStackDismissReason) => void;
  onPauseChange?: (id: string, paused: boolean) => void;
}) {
  const [items, setItems] = useState(() => [...notifications]);

  return (
    <ToastStack
      duration={duration}
      items={items}
      limit={limit}
      onDismiss={(id, reason) => {
        onDismiss?.(id, reason);
        setItems((current) => current.filter((item) => item.id !== id));
      }}
      {...(onPauseChange ? { onPauseChange } : {})}
    />
  );
}

beforeEach(() => {
  scopeAddMock.mockImplementation((setup: () => void) => {
    setup();
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  animateMock.mockReset();
  scopeAddMock.mockReset();
  scopeRevertMock.mockReset();
});

describe("ToastStack", () => {
  it("renders only the visible limit with semantic priority metadata", async () => {
    const view = render(<ControlledToastHarness />);

    await view.findByText("Build complete");
    expect(view.getByText("Review required")).not.toBeNull();
    expect(view.queryByText("Preview published")).toBeNull();
    expect(document.querySelectorAll("[data-easecraft-toast]")).toHaveLength(2);
    expect(
      document
        .querySelector('[data-easecraft-toast-id="string:review"]')
        ?.getAttribute("data-easecraft-toast-priority"),
    ).toBe("assertive");
    expect(view.getByRole("region").getAttribute("aria-label")).toContain("Notifications");
  });

  it("announces polite and assertive notifications with their final text", async () => {
    render(<ControlledToastHarness />);

    await act(async () => {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      });
    });

    const polite = document.querySelector<HTMLElement>('[role="status"][aria-live="polite"]');
    const assertive = document.querySelector<HTMLElement>('[role="status"][aria-live="assertive"]');

    expect(polite?.textContent).toContain("Build complete");
    expect(polite?.textContent).toContain("Package output is ready.");
    expect(assertive?.textContent).toContain("Review required");
    expect(assertive?.textContent).toContain("Keyboard checks need attention.");
  });

  it("announces title, description and action as separate words", async () => {
    render(
      <ToastStack
        items={[
          {
            action: { altText: "Undo archive", label: "Undo" },
            description: "Find it in the archive.",
            id: "archive",
            title: "Item archived",
          },
        ]}
        onDismiss={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(document.querySelector('[role="status"]')?.textContent).toBe(
        "Notification Item archived Find it in the archive. Undo archive",
      );
    });
  });

  it("lets an entrance run on when another notification arrives", async () => {
    const view = render(<ToastStack items={notifications.slice(0, 1)} onDismiss={vi.fn()} />);
    await view.findByText("Build complete");

    view.rerender(<ToastStack items={notifications.slice(0, 2)} onDismiss={vi.fn()} />);
    await view.findByText("Review required");

    expect(getContentAnimations()).toHaveLength(2);
    expect(scopeRevertMock).not.toHaveBeenCalled();
  });

  it("lets an exit run on when another notification arrives, then shows that one", async () => {
    const view = render(
      <ToastStack items={notifications.slice(0, 1)} limit={1} onDismiss={vi.fn()} />,
    );
    await view.findByText("Build complete");
    completeContentAnimation(0);
    animateMock.mockClear();

    fireEvent.click(view.getByRole("button", { name: "Dismiss notification" }));
    view.rerender(<ToastStack items={notifications.slice(1, 2)} limit={1} onDismiss={vi.fn()} />);
    expect(getContentAnimations()).toHaveLength(1);

    completeContentAnimation(0);
    await view.findByText("Review required");
    expect(view.queryByText("Build complete")).toBeNull();
  });

  it("retains a dismissed toast through exit before showing the queued item", async () => {
    const onDismiss = vi.fn();
    const view = render(<ControlledToastHarness onDismiss={onDismiss} />);

    await view.findByText("Build complete");
    completeContentAnimation(0);
    completeContentAnimation(1);
    animateMock.mockClear();

    const firstDismissButton = view.getAllByRole("button", { name: "Dismiss notification" })[0];

    if (!firstDismissButton) {
      throw new Error("Expected the first dismiss button");
    }

    fireEvent.click(firstDismissButton);

    const exitingToast = document.querySelector<HTMLElement>(
      '[data-easecraft-toast-id="string:build"]',
    );
    expect(onDismiss).toHaveBeenCalledWith("build", "close");
    expect(exitingToast?.getAttribute("data-easecraft-toast-state")).toBe("exiting");
    expect(view.queryByText("Preview published")).toBeNull();

    completeContentAnimation(0);

    await view.findByText("Preview published");
    expect(view.queryByText("Build complete")).toBeNull();
  });

  it("moves overflow through exit when the visible limit changes", async () => {
    const onDismiss = vi.fn();
    const view = render(<ToastStack items={notifications} limit={3} onDismiss={onDismiss} />);
    await view.findByText("Preview published");
    completeContentAnimation(0);
    completeContentAnimation(1);
    completeContentAnimation(2);
    animateMock.mockClear();

    view.rerender(<ToastStack items={notifications} limit={2} onDismiss={onDismiss} />);

    const overflow = document.querySelector<HTMLElement>(
      '[data-easecraft-toast-id="string:preview"]',
    );
    expect(overflow?.getAttribute("data-easecraft-toast-state")).toBe("exiting");
    expect(onDismiss).not.toHaveBeenCalled();

    completeContentAnimation(0);
    expect(view.queryByText("Preview published")).toBeNull();

    view.rerender(<ToastStack items={notifications} limit={3} onDismiss={onDismiss} />);
    await view.findByText("Preview published");
    expect(
      document
        .querySelector('[data-easecraft-toast-id="string:preview"]')
        ?.getAttribute("data-easecraft-toast-state"),
    ).toBe("entering");
  });

  it("reports action dismissal and invokes the action callback", async () => {
    const action = vi.fn();
    const onDismiss = vi.fn();
    const item: ToastStackItem = {
      action: { altText: "Undo archive", label: "Undo", onClick: action },
      id: "archive",
      title: "Item archived",
    };
    const view = render(<ToastStack items={[item]} onDismiss={onDismiss} />);

    await view.findByText("Item archived");
    fireEvent.click(view.getByRole("button", { name: "Undo" }));

    expect(action).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledWith("archive", "action");
  });

  it("forwards viewport pause and resume behavior for hover and focus", async () => {
    const onPauseChange = vi.fn();
    const view = render(<ControlledToastHarness onPauseChange={onPauseChange} />);
    const region = await view.findByRole("region");

    fireEvent.pointerMove(region);
    expect(onPauseChange).toHaveBeenCalledWith("build", true);
    expect(onPauseChange).toHaveBeenCalledWith("review", true);

    fireEvent.pointerLeave(region);
    expect(onPauseChange).toHaveBeenCalledWith("build", false);
    expect(onPauseChange).toHaveBeenCalledWith("review", false);

    view.getAllByRole("button", { name: "Dismiss notification" })[0]?.focus();
    expect(onPauseChange).toHaveBeenCalledWith("build", true);

    fireEvent.focusOut(region, { relatedTarget: document.body });
    window.dispatchEvent(new Event("blur"));
    expect(onPauseChange).toHaveBeenCalledWith("build", true);
    window.dispatchEvent(new Event("focus"));
    expect(onPauseChange).toHaveBeenCalledWith("build", false);
  });

  it("pauses auto-dismiss while hovered and resumes the remaining timer", async () => {
    const onDismiss = vi.fn();
    const view = render(
      <ToastStack
        duration={250}
        items={[{ id: "timer", title: "Timed notification" }]}
        onDismiss={onDismiss}
      />,
    );
    const region = await view.findByRole("region");

    fireEvent.pointerMove(region);
    await act(async () => {
      await wait(300);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.pointerLeave(region);
    await waitFor(() => {
      expect(onDismiss).toHaveBeenCalledWith("timer", "timeout");
    });
  });

  it("lets the others run out after one is closed with the mouse", async () => {
    const onDismiss = vi.fn();
    const view = render(
      <MotionProvider reducedMotion="always">
        <ControlledToastHarness duration={200} onDismiss={onDismiss} />
      </MotionProvider>,
    );
    await view.findByText("Build complete");
    const region = view.getByRole("region");

    fireEvent.pointerMove(region);
    press(view.getAllByRole("button", { name: "Dismiss notification" })[0], "mouse");
    fireEvent.pointerLeave(region);

    await waitFor(() => {
      expect(onDismiss).toHaveBeenCalledWith("review", "timeout");
    });
  });

  it.each(["mouse", "keyboard"] as const)(
    "lets the next one run out after the last was closed with the %s",
    async (device) => {
      const onDismiss = vi.fn();
      const stack = (id: string) => (
        <MotionProvider reducedMotion="always">
          <button type="button">Elsewhere</button>
          <ToastStack duration={200} items={[{ id, title: id }]} onDismiss={onDismiss} />
        </MotionProvider>
      );
      const view = render(stack("first"));
      await view.findByText("first");

      fireEvent.pointerMove(view.getByRole("region"));
      press(view.getByRole("button", { name: "Dismiss notification" }), device);
      expect(view.queryByText("first")).toBeNull();

      if (device === "keyboard") {
        // The focus is still in the stack, so whatever arrives there waits for it to leave.
        view.rerender(stack("second"));
        await view.findByText("second");
        await act(async () => {
          await wait(300);
        });
        expect(onDismiss).not.toHaveBeenCalledWith("second", "timeout");

        press(view.getByRole("button", { name: "Dismiss notification" }), device);
        expect(view.queryByText("second")).toBeNull();
        act(() => {
          view.getByRole("button", { name: "Elsewhere" }).focus();
        });
      }

      view.rerender(stack("last"));
      await waitFor(() => {
        expect(onDismiss).toHaveBeenCalledWith("last", "timeout");
      });
    },
  );

  it.each(["mouse", "keyboard"] as const)(
    "passes %s focus on when the app takes away the toast that has it",
    async (device) => {
      const onDismiss = vi.fn();
      const stack = (...ids: string[]) => (
        <MotionProvider reducedMotion="always">
          <ToastStack
            duration={200}
            items={ids.map((id) => ({ id, title: id }))}
            onDismiss={onDismiss}
          />
        </MotionProvider>
      );
      const view = render(stack("first", "second"));
      const title = await view.findByText("first");

      focusWith(device, title.closest("li"));
      view.rerender(stack("second"));

      if (device === "keyboard") {
        expect(document.activeElement?.hasAttribute("data-easecraft-toast-viewport")).toBe(true);
      } else {
        await waitFor(() => {
          expect(onDismiss).toHaveBeenCalledWith("second", "timeout");
        });
      }
    },
  );

  it("reports a completed pointer swipe as its dismissal reason", async () => {
    const onDismiss = vi.fn();
    const view = render(
      <ToastStack
        items={[{ id: "swipe", title: "Swipe notification" }]}
        onDismiss={onDismiss}
        swipeThreshold={20}
      />,
    );
    await view.findByText("Swipe notification");
    const toast = document.querySelector<HTMLElement>('[data-easecraft-toast-id="string:swipe"]');

    if (!toast) {
      throw new Error("Expected the swipe toast");
    }

    Object.defineProperties(toast, {
      hasPointerCapture: { configurable: true, value: () => true },
      releasePointerCapture: { configurable: true, value: () => undefined },
      setPointerCapture: { configurable: true, value: () => undefined },
    });
    fireEvent.pointerDown(toast, {
      button: 0,
      clientX: 0,
      clientY: 0,
      pointerId: 1,
      pointerType: "touch",
    });
    fireEvent.pointerMove(toast, {
      clientX: 60,
      clientY: 0,
      pointerId: 1,
      pointerType: "touch",
    });
    fireEvent.pointerUp(toast, {
      clientX: 60,
      clientY: 0,
      pointerId: 1,
      pointerType: "touch",
    });

    expect(onDismiss).toHaveBeenCalledWith("swipe", "swipe");
  });

  it("animates measured stack reflow after an exit completes", async () => {
    const view = render(<ControlledToastHarness />);
    await view.findByText("Build complete");
    stackToasts();
    completeContentAnimation(0);
    completeContentAnimation(1);
    animateMock.mockClear();

    const firstDismissButton = view.getAllByRole("button", { name: "Dismiss notification" })[0];

    if (!firstDismissButton) {
      throw new Error("Expected the first dismiss button");
    }

    fireEvent.click(firstDismissButton);
    completeContentAnimation(0);

    expect(animateMock).toHaveBeenCalledWith(
      getToast("review"),
      expect.objectContaining({
        duration: 300,
        ease: "inOut(3)",
        translate: ["0px 70px", "0px 0px"],
      }),
    );
  });

  it("lets toasts on their way carry on, and go on from where they are", async () => {
    const stack = (...ids: string[]) => (
      <ToastStack
        items={ids.map((id) => ({ id, title: id }))}
        limit={4}
        onDismiss={() => undefined}
      />
    );
    const view = render(stack("first", "second", "third"));
    await view.findByText("first");
    stackToasts();
    [0, 1, 2].forEach(completeContentAnimation);

    view.rerender(stack("second", "third"));
    completeContentAnimation(3);
    expect(getMoves()).toEqual([
      ["second", "0px 70px"],
      ["third", "0px 70px"],
    ]);

    // Halfway, one of them is closed and a new one arrives, which comes in below the others.
    getToast("second").style.translate = "0px 30px";
    getToast("third").style.translate = "0px 30px";
    animateMock.mockClear();
    view.rerender(stack("third", "fourth"));
    expect(getMoves()).toEqual([["fourth", "0px 30px"]]);

    // Once it has gone, the others have that much further to go, even the one still coming in.
    getToast("third").style.translate = "0px 10px";
    getToast("fourth").style.translate = "0px 20px";
    completeContentAnimation(0);
    expect(getMoves().slice(1)).toEqual([
      ["third", "0px 80px"],
      ["fourth", "0px 90px"],
    ]);
  });

  it.each([
    ["fixed", 500, []],
    ["at the bottom of the window", 430, [["build", "0px 70px"]]],
  ] as const)(
    "ignores scrolling, but not real moves, in a stack that is %s",
    async (_place, nextTop, moves) => {
      const view = render(<ToastStack items={notifications.slice(0, 1)} onDismiss={vi.fn()} />);
      await view.findByText("Build complete");
      const offset = vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(500);
      completeContentAnimation(0);
      animateMock.mockClear();

      vi.spyOn(window, "scrollY", "get").mockReturnValue(400);
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, -400, 300, 60),
      );
      offset.mockReturnValue(nextTop);
      view.rerender(<ToastStack items={notifications.slice(0, 2)} onDismiss={vi.fn()} />);
      await view.findByText("Review required");

      expect(getMoves().filter(([id]) => id === "build")).toEqual(moves);
    },
  );

  it("settles entry and exit immediately under reduced motion", async () => {
    const view = render(
      <MotionProvider reducedMotion="always">
        <ControlledToastHarness limit={1} />
      </MotionProvider>,
    );

    const title = await view.findByText("Build complete");
    await waitFor(() => {
      expect(title.closest("li")?.getAttribute("data-easecraft-toast-state")).toBe("present");
    });
    expect(animateMock).not.toHaveBeenCalled();

    fireEvent.click(view.getByRole("button", { name: "Dismiss notification" }));

    await view.findByText("Review required");
    expect(view.queryByText("Build complete")).toBeNull();
    expect(animateMock).not.toHaveBeenCalled();
  });

  it("rejects duplicate ids", () => {
    expect(() =>
      render(
        <ToastStack
          items={[
            { id: "duplicate", title: "First" },
            { id: "duplicate", title: "Second" },
          ]}
          onDismiss={() => undefined}
        />,
      ),
    ).toThrow("ToastStack received a duplicate id: duplicate");
  });

  it("renders a server-safe notification viewport", () => {
    const html = renderToString(<ToastStack items={notifications} onDismiss={() => undefined} />);

    expect(html).toContain("data-easecraft-toast-viewport");
    expect(animateMock).not.toHaveBeenCalled();
  });
});
