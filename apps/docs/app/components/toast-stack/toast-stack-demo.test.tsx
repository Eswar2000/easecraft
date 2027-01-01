// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ToastStackDemo } from "./toast-stack-demo";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// These run the real ToastStack, so they also cover its timers and what it leaves in the DOM.
function renderDemo() {
  const view = render(<ToastStackDemo />);
  const titles = () =>
    [...view.container.querySelectorAll("[data-easecraft-toast-title]")].map(
      ({ textContent }) => textContent,
    );
  const press = (name: string) => {
    fireEvent.click(view.getByRole("button", { name }));
  };
  fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));

  return {
    close: (title: string) => {
      const close = [...view.container.querySelectorAll("[data-easecraft-toast]")]
        .find((toast) => toast.textContent.includes(title))
        ?.querySelector("[data-easecraft-toast-close]");
      if (!close) throw new Error(`No notification called ${title}`);
      fireEvent.click(close);
    },
    press,
    stack: () => view.getByRole("region", { name: "Notifications (F8)" }),
    titles,
    view,
    wait: (milliseconds: number) => {
      act(() => {
        vi.advanceTimersByTime(milliseconds);
      });
    },
  };
}

it("shows three in order and lets the next one in when one leaves", () => {
  const { close, press, titles, view } = renderDemo();
  expect(view.getByText("Nothing new")).toBeTruthy();

  for (let count = 0; count < 5; count += 1) press("Save");
  expect(titles()).toEqual(["Page 1 saved", "Page 2 saved", "Page 3 saved"]);
  expect(view.getByText("2 more waiting")).toBeTruthy();

  close("Page 2");
  expect(titles()).toEqual(["Page 1 saved", "Page 3 saved", "Page 4 saved"]);
  expect(view.getByText("1 more waiting")).toBeTruthy();
  expect(view.getByText('onDismiss("page-2", "close")')).toBeTruthy();

  press("Clear all");
  expect(titles()).toEqual([]);
  expect(view.getByText("Nothing new")).toBeTruthy();
});

it("loses none of several that arrive at once", () => {
  const { press, titles, view } = renderDemo();

  act(() => {
    for (let count = 0; count < 9; count += 1) press("Save");
  });
  expect(titles()).toEqual(["Page 1 saved", "Page 2 saved", "Page 3 saved"]);
  expect(view.getByText("6 more waiting")).toBeTruthy();
});

it("keeps the urgent one until the connection is back, while others run out", () => {
  const { press, titles, wait } = renderDemo();
  press("Go offline");
  press("Save");

  wait(6000);
  expect(titles()).toEqual(["You are offline"]);

  press("Go online");
  expect(titles()).toEqual(["You are back online"]);
  wait(6000);
  expect(titles()).toEqual([]);
});

it("holds every line with the stack, and runs again after the last one was closed by hand", () => {
  const { close, press, stack, titles, view, wait } = renderDemo();
  const held = () => view.container.querySelector(".news")?.getAttribute("data-paused");
  press("Save");
  wait(4000);

  fireEvent.pointerMove(stack());
  expect(held()).toBe("true");
  wait(60000);
  expect(titles()).toEqual(["Page 1 saved"]);

  close("Page 1");
  press("Save");
  expect(held()).toBe("false");
  wait(6000);
  expect(titles()).toEqual([]);
});
