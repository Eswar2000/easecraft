// @vitest-environment jsdom

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { FilterGridDemo } from "./filter-grid-demo";

afterEach(cleanup);

// These run the real FilterGrid, so they also cover what it leaves in the DOM. Real motion takes
// real time, so the test that waits for it gets a limit that suits a slow machine.
function renderDemo() {
  const view = render(<FilterGridDemo />);
  return {
    count: () => view.getByRole("status").textContent,
    letters: () => [...view.container.querySelectorAll("li")].map((li) => li.textContent).join(""),
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    reduceMotion: () => {
      fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
    },
    signs: () => [
      ...new Set(
        [...view.container.querySelectorAll<HTMLElement>(".alphabet-letter")].map(
          ({ dataset }) => dataset["sign"],
        ),
      ),
    ],
    view,
  };
}

it("leaves the letters that have a feature, and draws its sign on every one of them", () => {
  const { count, letters, press, reduceMotion, signs, view } = renderDemo();
  reduceMotion();
  expect(letters()).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  expect(count()).toBe("26 letters");
  expect(signs()).toEqual([undefined]);

  press("With a hole");
  expect(letters()).toBe("ABDOPQR");
  expect(count()).toBe("7 letters");
  expect(signs()).toEqual(["hole"]);

  press("Same in a mirror");
  expect(letters()).toBe("AHIMOTUVWXY");
  expect(signs()).toEqual(["mirror"]);

  press("With an accent");
  expect(letters()).toBe("");
  expect(count()).toBe("No letters");
  expect(view.getByText("None of them has an accent.")).toBeTruthy();

  press("All");
  expect(letters()).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  expect(signs()).toEqual([undefined]);
  expect(view.queryByText("None of them has an accent.")).toBeNull();
});

it("keeps the filter when the order changes, and the order when the filter does", () => {
  const { letters, press, reduceMotion } = renderDemo();
  reduceMotion();
  press("Same upside down");
  expect(letters()).toBe("HINOSXZ");

  press("Most used");
  expect(letters()).toBe("OINSHXZ");

  press("All");
  expect(letters()).toBe("ETAOINSHRDLUCMFWYPVBGKQJXZ");
});

it("ends with the last filter when several interrupt each other", async () => {
  const { count, letters, press, signs, view } = renderDemo();
  for (const name of ["With a hole", "With an accent", "All", "Most used", "Same in a mirror"]) {
    press(name);
  }
  press("With a hole");
  expect(count()).toBe("7 letters");

  await waitFor(
    () => {
      expect(
        view.container.querySelectorAll('li:not([data-state="present"]), [inert]'),
      ).toHaveLength(0);
    },
    { timeout: 5000 },
  );
  expect(letters()).toBe("AORDPBQ");
  expect(signs()).toEqual(["hole"]);
}, 20_000);
