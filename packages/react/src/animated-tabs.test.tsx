import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render } from "@testing-library/react";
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

import { AnimatedTabs } from "./animated-tabs.js";
import { MotionProvider } from "./motion-provider.js";

interface TabItem {
  disabled?: boolean;
  label: string;
  panel: string;
  value: string;
}

const tabs = [
  { label: "Overview", panel: "Overview panel", value: "overview" },
  { disabled: true, label: "Disabled", panel: "Disabled panel", value: "disabled" },
  { label: "Activity", panel: "Activity panel", value: "activity" },
] satisfies readonly TabItem[];

function renderTabs(
  props: Partial<{
    activationMode: "automatic" | "manual";
    defaultValue: string;
    items: readonly TabItem[];
    loop: boolean;
    orientation: "horizontal" | "vertical";
    value: string;
  }> = {},
) {
  return render(
    <AnimatedTabs
      aria-label="Project views"
      getLabel={(tab: TabItem) => tab.label}
      getValue={(tab: TabItem) => tab.value}
      isDisabled={(tab: TabItem) => tab.disabled ?? false}
      items={tabs}
      {...props}
    >
      {(tab) => tab.panel}
    </AnimatedTabs>,
  );
}

function expectLinkedPanels(container: HTMLElement) {
  const triggers = container.querySelectorAll<HTMLElement>('[role="tab"]');
  const panels = container.querySelectorAll<HTMLElement>('[role="tabpanel"]');
  const ids = [...triggers, ...panels].map((element) => element.id);
  expect(panels).toHaveLength(triggers.length);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) {
    expect(id).toMatch(/^\S+$/u);
  }

  const doc = container.ownerDocument;
  for (const tab of triggers) {
    const panel = doc.getElementById(tab.getAttribute("aria-controls") ?? "");
    if (!panel || !container.contains(panel)) {
      throw new Error(`Missing panel for ${tab.id}`);
    }

    expect(panel.getAttribute("role")).toBe("tabpanel");
    expect(doc.getElementById(panel.getAttribute("aria-labelledby") ?? "")).toBe(tab);
    const selected = tab.getAttribute("aria-selected") === "true";
    expect(panel.hidden).toBe(!selected);
    expect(panel.tabIndex).toBe(selected ? 0 : -1);
    if (!selected) {
      expect(panel.childNodes).toHaveLength(0);
    }
  }
}

beforeEach(() => {
  scopeAddMock.mockImplementation((setup: () => void) => {
    setup();
  });
});

afterEach(() => {
  cleanup();
  animateMock.mockReset();
  scopeAddMock.mockReset();
  scopeRevertMock.mockReset();
});

describe("AnimatedTabs", () => {
  it("links every tab, including disabled tabs, and exposes only the selected panel", () => {
    const view = renderTabs();
    const tabList = view.getByRole("tablist", { name: "Project views" });
    const overviewTab = view.getByRole("tab", { name: "Overview" });
    const disabledTab = view.getByRole("tab", { name: "Disabled" });
    const panel = view.getByRole("tabpanel");

    expect(view.getAllByRole("tab")).toHaveLength(3);
    expectLinkedPanels(view.container);
    expect(tabList.getAttribute("aria-orientation")).toBe("horizontal");
    expect(overviewTab.getAttribute("aria-selected")).toBe("true");
    expect(overviewTab.tabIndex).toBe(0);
    expect((disabledTab as HTMLButtonElement).disabled).toBe(true);
    expect(disabledTab.getAttribute("aria-disabled")).toBe("true");
    expect(panel.textContent).toBe("Overview panel");
    expect(overviewTab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(overviewTab.id);
    expect(animateMock).not.toHaveBeenCalled();
  });

  it("keeps distinct tab and panel IDs across instances, reordering and controlled selection", () => {
    const values = [
      "a b",
      "a-20b",
      "a_0020b",
      "a%20b",
      "[]/#?&\"'",
      "\u{1f680}",
      "\u{1f681}",
      "\ud800",
      "",
    ];
    const group = (items: string[], value: string) => (
      <AnimatedTabs
        getLabel={(item) => item || "Empty"}
        getValue={(item) => item}
        items={items}
        value={value}
      >
        {(item) => item || "Empty panel"}
      </AnimatedTabs>
    );
    const view = render(
      <>
        {group(values, "")}
        {group(values, "a b")}
      </>,
    );
    expectLinkedPanels(view.container);
    const empty = view.getByRole("tab", { name: "Empty", selected: true });
    const panelId = empty.getAttribute("aria-controls");
    expect(view.getByRole("tabpanel", { name: "Empty" }).textContent).toBe("Empty panel");

    view.rerender(
      <>
        {group([...values].reverse(), "a-20b")}
        {group(values, "a b")}
      </>,
    );
    expectLinkedPanels(view.container);
    expect(view.getByRole("tabpanel", { name: "a-20b" }).textContent).toBe("a-20b");
    expect(empty.isConnected).toBe(true);
    expect(empty.getAttribute("aria-controls")).toBe(panelId);
  });

  it("navigates to and from an empty default value and animates the selected panel", () => {
    const view = renderTabs({
      defaultValue: "",
      items: [
        { label: "First", panel: "First panel", value: "first" },
        { label: "Empty", panel: "Empty panel", value: "" },
      ],
    });
    const empty = view.getByRole("tab", { name: "Empty", selected: true });
    const panel = view.getByRole("tabpanel", { name: "Empty" });
    expect(empty.tabIndex).toBe(0);
    expect(panel.textContent).toBe("Empty panel");

    fireEvent.keyDown(empty, { key: "ArrowLeft" });
    const first = view.getByRole("tab", { name: "First", selected: true });
    expect(document.activeElement).toBe(first);
    expect(animateMock.mock.calls[1]?.[1]).toMatchObject({ x: [-4, 0] });
    expect(panel.hidden).toBe(true);

    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement).toBe(empty);
    expect(view.getByRole("tabpanel")).toBe(panel);
    expect(animateMock.mock.calls[3]?.[0]).toBe(panel);
    expectLinkedPanels(view.container);
  });

  it("keeps panels linked and hides the indicator when every tab becomes disabled", () => {
    const view = renderTabs();
    const indicator = view.container.querySelector<HTMLElement>("[data-easecraft-tabs-indicator]");
    expect(indicator?.style.opacity).toBe("1");

    view.rerender(
      <AnimatedTabs
        getLabel={(tab) => tab.label}
        getValue={(tab) => tab.value}
        isDisabled={() => true}
        items={tabs}
      >
        {(tab) => tab.panel}
      </AnimatedTabs>,
    );

    expect(view.queryByRole("tab", { selected: true })).toBeNull();
    expect(view.queryByRole("tabpanel")).toBeNull();
    expect(indicator?.style.opacity).toBe("0");
    expectLinkedPanels(view.container);
  });

  it("automatically selects with horizontal arrows and skips disabled tabs", () => {
    const view = renderTabs();
    const overviewTab = view.getByRole("tab", { name: "Overview" });

    overviewTab.focus();
    fireEvent.keyDown(overviewTab, { key: "ArrowRight" });

    const activityTab = view.getByRole("tab", { name: "Activity" });
    expect(document.activeElement).toBe(activityTab);
    expect(activityTab.getAttribute("aria-selected")).toBe("true");
    expect(view.getByRole("tabpanel").textContent).toBe("Activity panel");

    fireEvent.keyDown(activityTab, { key: "ArrowRight" });
    expect(document.activeElement).toBe(overviewTab);
    expect(overviewTab.getAttribute("aria-selected")).toBe("true");
  });

  it("supports vertical manual activation with Home, End, Enter, and Space", () => {
    const view = renderTabs({ activationMode: "manual", orientation: "vertical" });
    const overviewTab = view.getByRole("tab", { name: "Overview" });
    const activityTab = view.getByRole("tab", { name: "Activity" });

    overviewTab.focus();
    fireEvent.keyDown(overviewTab, { key: "ArrowDown" });
    expect(document.activeElement).toBe(activityTab);
    expect(overviewTab.getAttribute("aria-selected")).toBe("true");
    expect(view.getByRole("tabpanel", { name: "Overview" }).textContent).toBe("Overview panel");

    fireEvent.keyDown(activityTab, { key: "Enter" });
    expect(activityTab.getAttribute("aria-selected")).toBe("true");
    expectLinkedPanels(view.container);

    fireEvent.keyDown(activityTab, { key: "Home" });
    expect(document.activeElement).toBe(overviewTab);
    fireEvent.keyDown(overviewTab, { key: " " });
    expect(overviewTab.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(overviewTab, { key: "End" });
    expect(document.activeElement).toBe(activityTab);
  });

  it("leads the Tab key to the focused tab, and to the selected one when none has the focus", () => {
    const view = renderTabs({ activationMode: "manual" });
    const overviewTab = view.getByRole("tab", { name: "Overview" });
    const activityTab = view.getByRole("tab", { name: "Activity" });

    overviewTab.focus();
    fireEvent.keyDown(overviewTab, { key: "ArrowRight" });
    expect([overviewTab.tabIndex, activityTab.tabIndex]).toEqual([-1, 0]);

    fireEvent.blur(activityTab);
    expect([overviewTab.tabIndex, activityTab.tabIndex]).toEqual([0, -1]);
  });

  it("leads the Tab key to a tab that was selected from outside", () => {
    const controlledTabs = (value: string) => (
      <AnimatedTabs
        aria-label="Project views"
        getLabel={(tab: TabItem) => tab.label}
        getValue={(tab: TabItem) => tab.value}
        items={tabs}
        value={value}
      >
        {(tab) => tab.panel}
      </AnimatedTabs>
    );
    const view = render(controlledTabs("overview"));

    view.rerender(controlledTabs("activity"));

    expect(view.getByRole("tab", { name: "Overview" }).tabIndex).toBe(-1);
    expect(view.getByRole("tab", { name: "Activity" }).tabIndex).toBe(0);
  });

  it("stops at the first and last enabled tabs when looping is disabled", () => {
    const view = renderTabs({ loop: false });
    const overviewTab = view.getByRole("tab", { name: "Overview" });
    const activityTab = view.getByRole("tab", { name: "Activity" });

    overviewTab.focus();
    fireEvent.keyDown(overviewTab, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(overviewTab);

    activityTab.focus();
    fireEvent.keyDown(activityTab, { key: "ArrowRight" });
    expect(document.activeElement).toBe(activityTab);
  });

  it("reports controlled changes without changing the rendered panel", () => {
    const onValueChange = vi.fn();
    const view = render(
      <AnimatedTabs
        aria-label="Project views"
        getLabel={(tab: TabItem) => tab.label}
        getValue={(tab: TabItem) => tab.value}
        items={tabs}
        onValueChange={onValueChange}
        value="overview"
      >
        {(tab) => tab.panel}
      </AnimatedTabs>,
    );

    fireEvent.click(view.getByRole("tab", { name: "Activity" }));

    expect(onValueChange).toHaveBeenCalledWith("activity");
    expect(view.getByRole("tabpanel").textContent).toBe("Overview panel");
  });

  it("animates selection changes and reverts an interrupted scope", () => {
    const view = renderTabs();
    const activityTab = view.getByRole("tab", { name: "Activity" });

    Object.defineProperties(activityTab, {
      offsetHeight: { configurable: true, value: 40 },
      offsetLeft: { configurable: true, value: 120 },
      offsetTop: { configurable: true, value: 0 },
      offsetWidth: { configurable: true, value: 90 },
    });

    fireEvent.click(activityTab);

    expect(animateMock).toHaveBeenCalledTimes(2);
    expect(animateMock.mock.calls[1]?.[0]).toBe(view.getByRole("tabpanel", { name: "Activity" }));
    expect(animateMock.mock.calls[0]?.[1]).toMatchObject({
      duration: 300,
      ease: "inOut(3)",
      height: 2,
      width: 90,
      x: 120,
      y: 38,
    });
    expect(animateMock.mock.calls[1]?.[1]).toMatchObject({
      duration: 300,
      ease: "out(3)",
      opacity: [0, 1],
      x: [4, 0],
    });

    fireEvent.click(view.getByRole("tab", { name: "Overview" }));

    expect(scopeRevertMock).toHaveBeenCalled();
    expect(view.getByRole("tabpanel").textContent).toBe("Overview panel");
  });

  it("repositions without panel animation when only orientation changes", () => {
    const view = renderTabs({ orientation: "horizontal" });

    view.rerender(
      <AnimatedTabs
        aria-label="Project views"
        getLabel={(tab: TabItem) => tab.label}
        getValue={(tab: TabItem) => tab.value}
        isDisabled={(tab: TabItem) => tab.disabled ?? false}
        items={tabs}
        orientation="vertical"
      >
        {(tab) => tab.panel}
      </AnimatedTabs>,
    );

    expect(animateMock).not.toHaveBeenCalled();
    expect(view.container.firstElementChild?.getAttribute("data-orientation")).toBe("vertical");
  });

  it("switches immediately without animation under reduced motion", () => {
    const view = render(
      <MotionProvider reducedMotion="always">
        <AnimatedTabs
          aria-label="Project views"
          getLabel={(tab: TabItem) => tab.label}
          getValue={(tab: TabItem) => tab.value}
          items={tabs}
        >
          {(tab) => tab.panel}
        </AnimatedTabs>
      </MotionProvider>,
    );

    fireEvent.click(view.getByRole("tab", { name: "Activity" }));

    expect(view.getByRole("tabpanel").textContent).toBe("Activity panel");
    expectLinkedPanels(view.container);
    expect(animateMock).not.toHaveBeenCalled();
  });

  it("forwards host props and refs", () => {
    const sectionRef = createRef<HTMLElement>();
    const view = render(
      <AnimatedTabs
        as="section"
        className="project-tabs"
        getLabel={(tab: TabItem) => tab.label}
        getValue={(tab: TabItem) => tab.value}
        items={tabs}
        ref={sectionRef}
      >
        {(tab) => tab.panel}
      </AnimatedTabs>,
    );

    expect(sectionRef.current).toBe(view.container.firstElementChild);
    expect(sectionRef.current?.className).toBe("project-tabs");
  });

  it.each(["duplicate", ""])("rejects duplicate values including %j", (value) => {
    expect(() =>
      render(
        <AnimatedTabs
          getLabel={(tab: TabItem) => tab.label}
          getValue={() => value}
          items={tabs.slice(0, 2)}
        >
          {(tab) => tab.panel}
        </AnimatedTabs>,
      ),
    ).toThrow(`AnimatedTabs received a duplicate value: ${value}`);
  });

  it("renders the selected semantic panel on the server", () => {
    const html = renderToString(
      <AnimatedTabs
        defaultValue="activity"
        getLabel={(tab: TabItem) => tab.label}
        getValue={(tab: TabItem) => tab.value}
        items={tabs}
      >
        {(tab) => tab.panel}
      </AnimatedTabs>,
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain("Activity panel");
    expectLinkedPanels(new DOMParser().parseFromString(html, "text/html").body);
    expect(animateMock).not.toHaveBeenCalled();
  });
});
