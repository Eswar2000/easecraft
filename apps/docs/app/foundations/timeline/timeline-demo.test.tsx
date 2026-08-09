// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TimelineDemo } from "./timeline-demo";

const timelineControls = vi.hoisted(() => ({
  pause: vi.fn(),
  play: vi.fn(),
  restart: vi.fn(),
  reverse: vi.fn(),
  seek: vi.fn(),
}));

vi.mock("easecraft", async (importOriginal) => {
  const actual = await importOriginal<typeof import("easecraft")>();

  return {
    ...actual,
    Timeline: ({ children, className }: import("easecraft").TimelineProps) => (
      <div className={className}>
        {typeof children === "function" ? children(timelineControls) : children}
      </div>
    ),
  };
});

afterEach(() => {
  cleanup();
  Object.values(timelineControls).forEach((control) => control.mockClear());
});

describe("TimelineDemo", () => {
  it("connects playback controls and reduced-motion state", () => {
    const view = render(<TimelineDemo />);
    const status = view.getByRole("status");

    fireEvent.click(view.getByRole("button", { name: "Pause" }));
    expect(status.textContent).toContain("Paused");
    expect(timelineControls.pause).toHaveBeenCalledTimes(1);

    fireEvent.click(view.getByRole("button", { name: "Play" }));
    expect(status.textContent).toContain("Playing");
    expect(timelineControls.play).toHaveBeenCalledTimes(1);

    fireEvent.click(view.getByRole("button", { name: "Restart" }));
    expect(status.textContent).toContain("Playing");
    expect(timelineControls.restart).toHaveBeenCalledTimes(1);

    fireEvent.click(view.getByRole("button", { name: "Reverse" }));
    expect(status.textContent).toContain("Reversing");
    expect(timelineControls.reverse).toHaveBeenCalledTimes(1);

    fireEvent.click(view.getByRole("button", { name: "Seek evidence" }));
    expect(status.textContent).toContain("Checkpoint");
    expect(timelineControls.seek).toHaveBeenCalledWith(440);

    const reducedMotion = view.getByRole("checkbox", { name: "Reduce motion" });
    fireEvent.click(reducedMotion);
    expect(reducedMotion).toHaveProperty("checked", true);
  });
});
