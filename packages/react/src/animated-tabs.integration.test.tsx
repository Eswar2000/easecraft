import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AnimatedTabs } from "./animated-tabs.js";
import { MotionProvider } from "./motion-provider.js";

const tabs = [
  { label: "Overview", panel: "Overview panel", value: "overview" },
  { label: "Activity", panel: "Activity panel", value: "activity" },
] as const;

afterEach(() => {
  cleanup();
});

describe("AnimatedTabs integration", () => {
  it("transfers focus only when the outgoing panel or its content had focus", () => {
    const renderSelection = (value: string) => (
      <MotionProvider reducedMotion="always">
        <AnimatedTabs
          getLabel={(tab) => tab.label}
          getValue={(tab) => tab.value}
          items={tabs}
          value={value}
        >
          {(tab) => <button type="button">{tab.panel}</button>}
        </AnimatedTabs>
        <button type="button">Outside</button>
      </MotionProvider>
    );
    const view = render(renderSelection("overview"));
    view.getByRole("button", { name: "Overview panel" }).focus();
    view.rerender(renderSelection("activity"));
    expect(document.activeElement).toBe(view.getByRole("tabpanel", { name: "Activity" }));

    view.rerender(renderSelection("overview"));
    expect(document.activeElement).toBe(view.getByRole("tabpanel", { name: "Overview" }));

    const outside = view.getByRole("button", { name: "Outside" });
    outside.focus();
    view.rerender(renderSelection("activity"));
    expect(document.activeElement).toBe(outside);
  });

  it("restores the interrupted panel and cleans up the active animation on unmount", () => {
    const view = render(
      <AnimatedTabs
        duration={10_000}
        getLabel={(tab) => tab.label}
        getValue={(tab) => tab.value}
        items={tabs}
      >
        {(tab) => tab.panel}
      </AnimatedTabs>,
    );
    const overview = view.getByRole("tabpanel", { name: "Overview" });

    fireEvent.click(view.getByRole("tab", { name: "Activity" }));

    const activity = view.getByRole("tabpanel", { name: "Activity" });
    expect(overview.hidden).toBe(true);
    expect(activity.style.opacity).not.toBe("");

    fireEvent.click(view.getByRole("tab", { name: "Overview" }));

    expect(activity.hidden).toBe(true);
    expect(activity.style.opacity).toBe("");
    expect(activity.style.transform).toBe("");
    expect(view.getByRole("tabpanel")).toBe(overview);
    expect(overview.style.opacity).not.toBe("");

    view.unmount();

    expect(overview.style.opacity).toBe("");
    expect(overview.style.transform).toBe("");
  });
});
