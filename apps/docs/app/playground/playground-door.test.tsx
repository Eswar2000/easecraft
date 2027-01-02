// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { PlaygroundDoor } from "./playground-door";
import { playgroundStorageKey, serializePlaygroundStorage } from "./playground-persistence";
import { changePlaygroundState, getDefaultPlaygroundState } from "./playground-state";

const leave = vi.fn<(href: string) => void>();

afterEach(() => {
  cleanup();
  leave.mockClear();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

it("leads to the components, which are also a link away without JavaScript", () => {
  const view = render(<PlaygroundDoor onLeave={leave} />);

  expect(leave).toHaveBeenCalledWith("/#components");
  expect(view.getByRole("link", { name: "See the components" }).getAttribute("href")).toBe(
    "/#components",
  );
});

it("goes on with the last session, unless the address asks for something else", () => {
  const session = changePlaygroundState(getDefaultPlaygroundState("number-ticker"), { value: 500 });
  window.localStorage.setItem(playgroundStorageKey, serializePlaygroundStorage(session));
  render(<PlaygroundDoor onLeave={leave} />);
  expect(leave).toHaveBeenLastCalledWith("/playground?v=1&component=number-ticker&value=500");

  cleanup();
  window.history.replaceState(null, "", "/playground?v=1&component=unknown");
  render(<PlaygroundDoor onLeave={leave} />);
  expect(leave).toHaveBeenLastCalledWith("/#components");
});
