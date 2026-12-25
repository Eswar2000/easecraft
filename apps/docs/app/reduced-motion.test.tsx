// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("easecraft", async (importOriginal) => {
  const actual = await importOriginal<typeof import("easecraft")>();

  function MotionProbe() {
    const config = actual.useMotionConfig();
    return (
      <span
        data-motion-mode={config.reducedMotionMode}
        data-reduced-motion={config.reducedMotion}
        data-testid="motion-probe"
      />
    );
  }

  return {
    ...actual,
    AnimatedAccordion: MotionProbe,
    AnimatedTabs: MotionProbe,
    FilterGrid: MotionProbe,
    MotionDialog: MotionProbe,
    NumberTicker: MotionProbe,
    ScrollReveal: MotionProbe,
    StaggeredList: MotionProbe,
    TextReveal: MotionProbe,
    ToastStack: MotionProbe,
  };
});

vi.mock("easecraft-registry/compositions/command-palette", async () => {
  const { useMotionConfig } = await import("easecraft");
  return {
    CommandPalette: () => {
      const config = useMotionConfig();
      return (
        <span
          data-motion-mode={config.reducedMotionMode}
          data-reduced-motion={config.reducedMotion}
          data-testid="motion-probe"
        />
      );
    },
  };
});

import { ComponentExplorer } from "./component-explorer";
import { AnimatedAccordionDemo } from "./components/animated-accordion/animated-accordion-demo";
import { AnimatedTabsDemo } from "./components/animated-tabs/animated-tabs-demo";
import { FilterGridDemo } from "./components/filter-grid/filter-grid-demo";
import { MotionDialogDemo } from "./components/motion-dialog/motion-dialog-demo";
import { NumberTickerDemo } from "./components/number-ticker/number-ticker-demo";
import { ScrollRevealDemo } from "./components/scroll-reveal/scroll-reveal-demo";
import { StaggeredListDemo } from "./components/staggered-list/staggered-list-demo";
import { TextRevealDemo } from "./components/text-reveal/text-reveal-demo";
import { ToastStackDemo } from "./components/toast-stack/toast-stack-demo";
import { CompositionExplorer } from "./compositions/composition-explorer";
import { CompositionPreview } from "./compositions/composition-preview";
import { TimelineDemo } from "./foundations/timeline/timeline-demo";

let systemReduced = false;
const listeners = new Set<() => void>();

beforeEach(() => {
  systemReduced = false;
  listeners.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query === "(prefers-reduced-motion: reduce)" && systemReduced;
    },
    addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setSystemReduced(value: boolean) {
  act(() => {
    systemReduced = value;
    listeners.forEach((listener) => {
      listener();
    });
  });
}

describe("documentation reduced-motion previews", () => {
  it.each([
    ["component explorer", ComponentExplorer],
    ["animated accordion", AnimatedAccordionDemo],
    ["animated tabs", AnimatedTabsDemo],
    ["filter grid", FilterGridDemo],
    ["motion dialog", MotionDialogDemo],
    ["number ticker", NumberTickerDemo],
    ["scroll reveal", ScrollRevealDemo],
    ["staggered list", StaggeredListDemo],
    ["text reveal", TextRevealDemo],
    ["toast stack", ToastStackDemo],
  ] as const)("%s follows preference changes and the reduction switch", (_name, Demo) => {
    const view = render(<Demo />);
    const assertProbes = (mode: string, reduced: boolean) => {
      const probes = view.getAllByTestId("motion-probe");
      expect(probes.length).toBeGreaterThan(0);
      probes.forEach((probe) => {
        expect(probe.getAttribute("data-motion-mode")).toBe(mode);
        expect(probe.getAttribute("data-reduced-motion")).toBe(String(reduced));
      });
    };

    assertProbes("system", false);
    setSystemReduced(true);
    assertProbes("system", true);
    fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
    setSystemReduced(false);
    assertProbes("always", true);
    fireEvent.click(view.getByRole("checkbox", { name: "Reduce motion" }));
    assertProbes("system", false);
  });

  it("announces new timeline playback only when normal motion resumes", async () => {
    setSystemReduced(true);
    const view = render(<TimelineDemo />);
    const toggle = view.getByRole("checkbox", { name: "Reduce motion" });
    const status = view.getByRole("status");
    await view.findByText("Sequence / Complete");

    setSystemReduced(false);
    expect(status.textContent).toBe("Sequence / Playing");
    fireEvent.click(view.getByRole("button", { name: "Pause" }));
    view.rerender(<TimelineDemo />);
    expect(status.textContent).toBe("Sequence / Paused");

    fireEvent.click(toggle);
    await view.findByText("Sequence / Complete");
    fireEvent.click(toggle);
    expect(status.textContent).toBe("Sequence / Playing");
  });

  it("uses system preference for composition previews and honors explicit overrides", () => {
    const view = render(<CompositionPreview slug="command-palette" />);
    const probe = view.getByTestId("motion-probe");

    expect(probe.getAttribute("data-reduced-motion")).toBe("false");
    setSystemReduced(true);
    expect(probe.getAttribute("data-reduced-motion")).toBe("true");
    view.rerender(<CompositionPreview reducedMotion={false} slug="command-palette" />);
    expect(probe.getAttribute("data-motion-mode")).toBe("never");
    expect(probe.getAttribute("data-reduced-motion")).toBe("false");
    view.rerender(<CompositionPreview reducedMotion slug="command-palette" />);
    setSystemReduced(false);
    expect(probe.getAttribute("data-motion-mode")).toBe("always");
    expect(probe.getAttribute("data-reduced-motion")).toBe("true");
  });

  it("returns composition explorer previews to system mode after simulation", () => {
    const view = render(<CompositionExplorer />);
    const toggle = view.getByRole("checkbox", { name: "Reduce motion" });
    const assertProbes = (mode: string, reduced: boolean) => {
      view.getAllByTestId("motion-probe").forEach((probe) => {
        expect(probe.getAttribute("data-motion-mode")).toBe(mode);
        expect(probe.getAttribute("data-reduced-motion")).toBe(String(reduced));
      });
    };

    setSystemReduced(true);
    assertProbes("system", true);
    fireEvent.click(toggle);
    assertProbes("always", true);
    fireEvent.click(toggle);
    assertProbes("system", true);
  });
});
