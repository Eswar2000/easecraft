// @vitest-environment jsdom

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { MotionDialogDemo } from "./motion-dialog-demo";

afterEach(cleanup);

// These run the real MotionDialog, so they also cover what it leaves in the DOM.
function renderDemo() {
  const view = render(<MotionDialogDemo />);
  return {
    dialog: () => view.queryByRole("dialog", { name: "For what?" }),
    press: (name: string) => {
      fireEvent.click(view.getByRole("button", { name }));
    },
    sentence: (ending: string) =>
      view.getByRole("button", { name: `Only interrupt people for ${ending}` }),
    toggle: (name: string) => {
      fireEvent.click(view.getByRole("checkbox", { name }));
    },
    view,
  };
}

it("ends the sentence with the answer, then puts focus back on it", async () => {
  const { dialog, press, sentence, toggle, view } = renderDemo();
  toggle("Reduce motion");

  fireEvent.click(sentence("what?"));
  expect(document.activeElement).toBe(view.getByRole("button", { name: "what cannot wait." }));

  press("what cannot be undone.");
  expect(dialog()).toBeNull();
  await waitFor(() => {
    expect(document.activeElement).toBe(sentence("what cannot be undone."));
  });

  fireEvent.click(sentence("what cannot be undone."));
  expect(document.activeElement).toBe(view.getByRole("button", { name: "what cannot be undone." }));
  press("Never mind");
  expect(dialog()).toBeNull();
  expect(sentence("what cannot be undone.")).toBeTruthy();
});

it("keeps the dialog until it has left, and takes only the first answer", async () => {
  const { dialog, press, sentence } = renderDemo();

  fireEvent.click(sentence("what?"));
  press("what cannot wait.");
  expect(dialog()).not.toBeNull();
  press("what cannot be undone.");

  await waitFor(() => {
    expect(dialog()).toBeNull();
  });
  expect(sentence("what cannot wait.")).toBeTruthy();
});

it("ignores Escape when only its own buttons may close it", () => {
  const { dialog, press, sentence, toggle } = renderDemo();
  toggle("Reduce motion");
  toggle("Escape or a click outside closes it");

  fireEvent.click(sentence("what?"));
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  expect(dialog()).not.toBeNull();

  press("Never mind");
  expect(dialog()).toBeNull();
});
