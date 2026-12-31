// @vitest-environment jsdom

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { NumberTickerDemo } from "./number-ticker-demo";

afterEach(cleanup);

// These run the real NumberTicker, so they fail if the chart stops following what it paints.
function renderDemo() {
  const view = render(<NumberTickerDemo />);
  const find = (selector: string) => {
    const element = view.container.querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`Missing ${selector}`);
    return element;
  };

  return {
    painted: () => find("[data-easecraft-number-value]").textContent,
    position: (mark: "--now" | "--start") =>
      Number.parseFloat(find(".ticker-chart").style.getPropertyValue(mark)),
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    summary: () => find(".ticker dl > div:last-child dt").textContent,
    ticks: () => find(".ticker-ticks").childElementCount,
    view,
  };
}

it("charts each painted value and turns around from the last one", async () => {
  const { painted, position, press, summary, ticks } = renderDemo();
  const finish = () =>
    waitFor(
      () => {
        expect(position("--now")).toBe(100);
      },
      { timeout: 5000 },
    );

  await finish();
  expect(position("--start")).toBe(0);
  expect(ticks()).toBeGreaterThan(3);
  expect(summary()).toBe(`900 to 1,100 in ${ticks().toString()} painted values`);

  press("900");
  await waitFor(
    () => {
      expect(position("--now")).toBeLessThan(90);
    },
    { interval: 5, timeout: 5000 },
  );
  const [turn, turnedAt] = [position("--now"), painted()];
  press("1,100");
  expect(turn).toBeGreaterThan(0);
  expect(position("--start")).toBe(turn);
  expect(ticks()).toBe(0);

  await finish();
  expect(summary()).toBe(`${turnedAt} to 1,100 in ${ticks().toString()} painted values`);
}, 20_000);

it.each([
  ["1,000", "900", "1,100"],
  ["0.0", "-9.5", "9.5"],
  ["1,00,000", "99,900", "1,00,100"],
  ["10,00\u00a0€", "9,50\u00a0€", "10,50\u00a0€"],
])("reaches both ends around %s in one step when motion is reduced", (boundary, low, high) => {
  const { position, press, summary, ticks, view } = renderDemo();
  fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
  press(boundary);
  expect(summary()).toBe(`${low} to ${high} in 1 painted value`);
  expect([position("--start"), position("--now"), ticks()]).toEqual([0, 100, 1]);

  press(low);
  expect(summary()).toBe(`${high} to ${low} in 1 painted value`);
  expect([position("--start"), position("--now"), ticks()]).toEqual([100, 0, 1]);
});
