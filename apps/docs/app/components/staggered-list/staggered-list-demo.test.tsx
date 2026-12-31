// @vitest-environment jsdom

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { StaggeredListDemo } from "./staggered-list-demo";

afterEach(cleanup);

// These run the real StaggeredList, so they also cover what it leaves in the DOM. Real motion takes
// real time, so the test that waits for it gets a limit that suits a slow machine.
function renderDemo() {
  const view = render(<StaggeredListDemo />);
  return {
    names: () =>
      [...view.container.querySelectorAll("li")].map(
        (item) => item.querySelector(".sequence-name")?.textContent,
      ),
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    reduceMotion: () => {
      fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
    },
    summary: () => view.getByRole("status").textContent,
    unsettled: () => view.container.querySelectorAll('li:not([data-state="present"]), [inert]'),
    view,
  };
}

it("ends with the latest list, in order, when changes interrupt each other", async () => {
  const { names, press, summary, unsettled } = renderDemo();
  const settle = () =>
    waitFor(
      () => {
        expect(unsettled()).toHaveLength(0);
      },
      { timeout: 5000 },
    );

  press("Remove Keys");
  press("Remove Ink");
  press("Reorder");
  press("All");
  press("Remove Layout");
  expect(summary()).toBe("Layout removed, then 5 closed up");
  await settle();
  expect(names()).toEqual(["Keys", "Tweens", "Ink", "Paint", "Story"]);

  press("All");
  expect(summary()).toBe("Layout came back");
  await settle();
  expect(names()).toEqual(["Layout", "Keys", "Tweens", "Ink", "Paint", "Story"]);
}, 20_000);

it("keeps focus on a control when the last item is removed", () => {
  const { names, press, reduceMotion, view } = renderDemo();
  reduceMotion();
  view.getByRole("button", { name: "Remove Story" }).focus();

  for (const next of ["Layout", "Keys", "Tweens", "Ink", "Paint"]) {
    fireEvent.click(document.activeElement ?? document.body);
    expect(document.activeElement?.getAttribute("aria-label")).toBe(`Remove ${next}`);
  }

  press("Remove Paint");
  expect(names()).toEqual([]);
  expect(document.activeElement).toBe(view.getByRole("button", { name: "All" }));
});

it("fills an empty list when it is replayed", () => {
  const { names, press, reduceMotion, summary } = renderDemo();
  reduceMotion();
  press("None");
  expect(names()).toEqual([]);
  expect(summary()).toBe("All 6 removed");

  press("Replay");
  expect(names()).toEqual(["Story", "Layout", "Keys", "Tweens", "Ink", "Paint"]);
  expect(summary()).toBe("All 6 entered");
});
