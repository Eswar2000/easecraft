import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ToastStack } from "./toast-stack.js";

afterEach(() => {
  cleanup();
});

describe("ToastStack integration", () => {
  it("lets a toast that is closed while it still comes in leave from where it is", async () => {
    const stack = (...ids: string[]) => (
      <ToastStack
        entryDuration={1000}
        exitDuration={1000}
        items={ids.map((id) => ({ id, title: id }))}
        onDismiss={() => undefined}
      />
    );
    const view = render(stack("build"));
    const title = await view.findByText("build");
    const content = title.closest<HTMLElement>("[data-easecraft-toast-content]");

    await waitFor(() => {
      expect(Number(content?.style.opacity)).toBeGreaterThan(0.1);
    });
    const opacity = Number(content?.style.opacity);
    view.rerender(stack());

    expect(opacity).toBeLessThan(1);
    expect(Number(content?.style.opacity)).toBeCloseTo(opacity, 1);
  });

  it("restores in-flight toast styles when its Anime.js scope reverts", async () => {
    const view = render(
      <ToastStack
        entryDuration={10_000}
        items={[{ id: "build", title: "Build complete" }]}
        onDismiss={() => undefined}
      />,
    );
    const title = await view.findByText("Build complete");
    const content = title.closest<HTMLElement>("[data-easecraft-toast-content]");

    if (!content) {
      throw new Error("Expected toast content");
    }

    await waitFor(() => {
      expect(content.style.opacity).not.toBe("");
    });

    view.unmount();

    await waitFor(() => {
      expect(content.style.opacity).toBe("");
      expect(content.style.transform).toBe("");
    });
  });
});
