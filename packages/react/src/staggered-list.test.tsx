import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { animateMock, scopeAddMock, scopeRevertMock, staggerDelay, staggerMock } = vi.hoisted(
  () => ({
    animateMock: vi.fn(),
    scopeAddMock: vi.fn(),
    scopeRevertMock: vi.fn(),
    staggerDelay: vi.fn(),
    staggerMock: vi.fn(),
  }),
);

vi.mock("animejs/animation", async (importOriginal) => {
  const animationModule = await importOriginal<typeof import("animejs/animation")>();

  return { ...animationModule, animate: animateMock };
});

vi.mock("animejs/scope", () => ({
  createScope: vi.fn(() => ({ add: scopeAddMock, revert: scopeRevertMock })),
}));

vi.mock("animejs/utils", () => ({ stagger: staggerMock }));

import { MotionProvider } from "./motion-provider.js";
import { StaggeredList } from "./staggered-list.js";

interface Project {
  id: number;
  name: string;
}

const projects = [
  { id: 1, name: "Alpha" },
  { id: 2, name: "Beta" },
  { id: 3, name: "Gamma" },
  { id: 4, name: "Delta" },
  { id: 5, name: "Epsilon" },
] satisfies readonly Project[];

const getProjectKey = (project: Project) => project.id;
const renderName = (project: Project) => project.name;

/** Gives displayed items 50px rows in DOM order, below the list's `data-top` and what scrolled. */
function mockRows(getScrolled = () => 0) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const list = this.closest<HTMLElement>("ul");

    if (!list || list.hidden) {
      return new DOMRect();
    }

    const row = Array.from(list.children).indexOf(this);

    return new DOMRect(0, Number(list.dataset["top"] ?? 0) + row * 50 - getScrolled(), 100, 40);
  });
}

function getMoves() {
  return animateMock.mock.calls
    .filter(([, parameters]) => "x" in (parameters as object))
    .map(([item, parameters]) => [
      (item as HTMLElement).textContent,
      (parameters as { y: number[] }).y[0],
    ]);
}

function getAnimationParameters(callIndex: number) {
  return animateMock.mock.calls[callIndex]?.[1] as { onComplete?: () => void };
}

beforeEach(() => {
  scopeAddMock.mockImplementation((setup: () => void) => {
    setup();
  });
  staggerMock.mockReturnValue(staggerDelay);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  animateMock.mockReset();
  scopeAddMock.mockReset();
  scopeRevertMock.mockReset();
  staggerMock.mockReset();
});

describe("StaggeredList", () => {
  it("renders semantic items and bounds the initial stagger", () => {
    const listRef = createRef<HTMLOListElement>();
    const view = render(
      <StaggeredList
        as="ol"
        aria-label="Projects"
        getKey={(project) => project.id}
        interval={100}
        items={projects}
        maxDelay={120}
        ref={listRef}
      >
        {(project) => <span>{project.name}</span>}
      </StaggeredList>,
    );
    const list = view.getByRole("list", { name: "Projects" });
    const listItems = view.getAllByRole("listitem");

    expect(list).toBeInstanceOf(HTMLOListElement);
    expect(listRef.current).toBe(list);
    expect(listItems).toHaveLength(5);
    expect(listItems.map((item) => item.textContent)).toEqual([
      "Alpha",
      "Beta",
      "Gamma",
      "Delta",
      "Epsilon",
    ]);
    expect(staggerMock).toHaveBeenCalledWith(30, { from: "first", start: 0 });
    expect(animateMock).toHaveBeenCalledWith(
      listItems,
      expect.objectContaining({
        delay: staggerDelay,
        duration: 300,
        ease: "out(3)",
        opacity: [0, 1],
        y: [12, 0],
      }),
    );
    expect(typeof getAnimationParameters(0).onComplete).toBe("function");
  });

  it("retains an exiting item, transfers focus, and removes it after completion", () => {
    const view = render(
      <StaggeredList getKey={(project: Project) => project.id} items={projects.slice(0, 2)}>
        {(project) => <button type="button">{project.name}</button>}
      </StaggeredList>,
    );

    act(() => {
      getAnimationParameters(0).onComplete?.();
    });

    view.getByRole("button", { name: "Alpha" }).focus();
    view.rerender(
      <StaggeredList getKey={(project: Project) => project.id} items={projects.slice(1, 2)}>
        {(project) => <button type="button">{project.name}</button>}
      </StaggeredList>,
    );

    const exitingItem = view.getByText("Alpha").closest("li");
    expect(exitingItem?.dataset["state"]).toBe("exiting");
    expect(exitingItem?.getAttribute("aria-hidden")).toBe("true");
    expect(exitingItem?.hasAttribute("inert")).toBe(true);
    expect(document.activeElement).toBe(view.getByRole("button", { name: "Beta" }));

    act(() => {
      getAnimationParameters(1).onComplete?.();
    });

    expect(view.queryByText("Alpha")).toBeNull();
    expect(view.getAllByRole("listitem")).toHaveLength(1);
  });

  it("moves focus to the list itself when no other item is left", () => {
    const renderButton = (project: Project) => <button type="button">{project.name}</button>;
    const view = render(
      <StaggeredList getKey={getProjectKey} items={projects.slice(0, 2)}>
        {renderButton}
      </StaggeredList>,
    );
    const list = view.getByRole("list");

    act(() => {
      getAnimationParameters(0).onComplete?.();
    });
    view.getByRole("button", { name: "Beta" }).focus();
    view.rerender(
      <StaggeredList getKey={getProjectKey} items={[]}>
        {renderButton}
      </StaggeredList>,
    );
    expect(document.activeElement).toBe(list);

    act(() => {
      getAnimationParameters(1).onComplete?.();
    });
    expect(list.children).toHaveLength(0);
    expect(document.activeElement).toBe(list);
  });

  it("applies item changes immediately without animation under reduced motion", () => {
    const view = render(
      <MotionProvider reducedMotion="always">
        <StaggeredList getKey={(project: Project) => project.id} items={projects.slice(0, 2)}>
          {(project) => project.name}
        </StaggeredList>
      </MotionProvider>,
    );

    expect(animateMock).not.toHaveBeenCalled();
    expect(view.getAllByRole("listitem")).toHaveLength(2);

    view.rerender(
      <MotionProvider reducedMotion="always">
        <StaggeredList getKey={(project: Project) => project.id} items={projects.slice(1, 2)}>
          {(project) => project.name}
        </StaggeredList>
      </MotionProvider>,
    );

    expect(animateMock).not.toHaveBeenCalled();
    expect(view.queryByText("Alpha")).toBeNull();
    expect(view.getAllByRole("listitem")).toHaveLength(1);
  });

  it.each([
    { listScrolled: 300, scrollY: 300, what: "the page" },
    { listScrolled: 0, scrollY: 300, what: "the page behind a fixed or sticky list" },
    { listScrolled: 300, scrollY: 0, what: "a panel around the list" },
  ])("keeps DOM nodes and animates only real moves after $what scrolled", (after) => {
    let scrolled = false;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => (scrolled ? after.scrollY : 0));
    mockRows(() => (scrolled ? after.listScrolled : 0));
    const view = render(
      <StaggeredList getKey={getProjectKey} items={projects.slice(0, 3)}>
        {renderName}
      </StaggeredList>,
    );
    const [alphaItem, betaItem, gammaItem] = view.getAllByRole("listitem");

    act(() => {
      getAnimationParameters(0).onComplete?.();
    });
    animateMock.mockClear();
    scrolled = true;
    view.rerender(
      <StaggeredList getKey={getProjectKey} items={projects.slice(0, 2).reverse()}>
        {renderName}
      </StaggeredList>,
    );

    expect(view.getAllByRole("listitem", { hidden: true })).toEqual([
      betaItem,
      alphaItem,
      gammaItem,
    ]);
    expect(animateMock).toHaveBeenCalledWith(betaItem, {
      duration: 300,
      ease: "inOut(3)",
      x: [0, 0],
      y: [50, 0],
    });
    expect(getMoves()).toEqual([
      ["Beta", 50],
      ["Alpha", -50],
    ]);
  });

  it("closes the gap of a removed item by its height, even if the page scrolled meanwhile", () => {
    let scrollY = 0;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => scrollY);
    mockRows();
    const view = render(
      <StaggeredList getKey={getProjectKey} items={projects.slice(0, 2)}>
        {renderName}
      </StaggeredList>,
    );

    act(() => {
      getAnimationParameters(0).onComplete?.();
    });
    view.rerender(
      <StaggeredList getKey={getProjectKey} items={projects.slice(1, 2)}>
        {renderName}
      </StaggeredList>,
    );
    expect(getMoves()).toEqual([]);

    scrollY = 300;
    act(() => {
      getAnimationParameters(1).onComplete?.();
    });
    expect(getMoves()).toEqual([["Beta", 50]]);
  });

  it("starts moves from where items were shown before the same update moved or showed the list", () => {
    mockRows();
    // Browsers scroll the page during an update to keep the reader's place. That is not a move.
    vi.spyOn(window, "scrollY", "get").mockImplementation(() =>
      Number(document.querySelector("ul")?.dataset["top"] ?? 0),
    );
    const view = render(
      <StaggeredList data-top={100} getKey={getProjectKey} items={projects.slice(0, 2)}>
        {renderName}
      </StaggeredList>,
    );

    act(() => {
      getAnimationParameters(0).onComplete?.();
    });
    view.rerender(
      <StaggeredList data-top={140} getKey={getProjectKey} items={projects.slice(0, 2).reverse()}>
        {renderName}
      </StaggeredList>,
    );
    expect(getMoves()).toEqual([
      ["Beta", 10],
      ["Alpha", -90],
    ]);

    view.rerender(
      <StaggeredList
        data-top={140}
        getKey={getProjectKey}
        hidden
        items={projects.slice(0, 2).reverse()}
      >
        {renderName}
      </StaggeredList>,
    );
    animateMock.mockClear();
    view.rerender(
      <StaggeredList data-top={140} getKey={getProjectKey} items={projects.slice(0, 2)}>
        {renderName}
      </StaggeredList>,
    );
    expect(getMoves()).toEqual([]);
  });

  it("starts over only when an item or its key changes, not on every new array or function", () => {
    const view = render(
      <StaggeredList getKey={(project: Project) => project.id} items={projects.slice(0, 2)}>
        {(project) => project.name}
      </StaggeredList>,
    );

    view.rerender(
      <StaggeredList getKey={(project: Project) => project.id} items={projects.slice(0, 2)}>
        {(project) => project.name.toUpperCase()}
      </StaggeredList>,
    );
    expect(view.getByText("ALPHA")).not.toBeNull();
    expect(animateMock).toHaveBeenCalledTimes(1);
    expect(scopeRevertMock).not.toHaveBeenCalled();

    view.rerender(
      <StaggeredList getKey={(project: Project) => project.name} items={projects.slice(0, 2)}>
        {(project) => project.name}
      </StaggeredList>,
    );
    expect(view.getAllByText("Alpha").map((item) => item.dataset["state"])).toEqual([
      "exiting",
      "entering",
    ]);
  });

  describe("when some items leave and others arrive", () => {
    const renderButton = (project: Project) => <button type="button">{project.name}</button>;
    const renderList = (...ids: number[]) => (
      <StaggeredList
        getKey={getProjectKey}
        items={projects.filter(({ id }) => ids.includes(id)).map((project) => ({ ...project }))}
      >
        {renderButton}
      </StaggeredList>
    );
    const getItem = (name: string) => {
      const item = Array.from(document.querySelectorAll("li")).find(
        ({ textContent }) => textContent === name,
      );

      if (!item) {
        throw new Error(`Expected the item ${name}`);
      }

      return item;
    };
    const getAnimated = () =>
      animateMock.mock.calls.map(([targets]) =>
        [targets as HTMLElement | HTMLElement[]].flat().map(({ textContent }) => textContent),
      );
    const showFirstTwo = () => {
      const view = render(renderList(1, 2));
      act(() => {
        getAnimationParameters(0).onComplete?.();
      });
      animateMock.mockClear();

      return view;
    };

    it("lets the new ones in once the others have gone, and only once", () => {
      const view = showFirstTwo();
      view.rerender(renderList(2, 3, 4));
      // The same keys again are no change, even on new objects.
      view.rerender(renderList(2, 3, 4));
      expect(getAnimated()).toEqual([["Alpha"], ["Alpha"]]);
      expect(getItem("Gamma").dataset["state"]).toBe("entering");
      expect(getItem("Gamma").style.display).toBe("none");

      act(() => {
        getAnimationParameters(1).onComplete?.();
      });
      expect(view.queryByText("Alpha")).toBeNull();
      expect(getItem("Gamma").style.display).toBe("");
      expect(getAnimated().slice(2)).toEqual([["Gamma", "Delta"]]);
    });

    it("keeps none of them waiting for longer than the next change", () => {
      const view = showFirstTwo();
      view.rerender(renderList(2, 3, 4));
      view.rerender(renderList(3, 5));

      expect(view.queryByText("Delta")).toBeNull();
      expect(getItem("Gamma").style.display).toBe("");
      expect(getItem("Epsilon").style.display).toBe("none");
    });

    it("moves focus past those that are still waiting", () => {
      const view = render(renderList(1, 5));
      view.getByRole("button", { name: "Alpha" }).focus();
      view.rerender(renderList(2, 5));

      expect(getItem("Beta").style.display).toBe("none");
      expect(document.activeElement).toBe(view.getByRole("button", { name: "Epsilon" }));
    });

    it("lets interrupted ones go on from how they look", () => {
      mockRows();
      const view = showFirstTwo();
      view.rerender(renderList(1, 2, 3));
      getItem("Gamma").style.opacity = "0.4";
      view.rerender(renderList(1, 2));
      expect(animateMock).toHaveBeenLastCalledWith(
        getItem("Gamma"),
        expect.objectContaining({ duration: 72, opacity: [0.4, 0] }),
      );

      getItem("Gamma").style.opacity = "0.2";
      view.rerender(renderList(1, 2, 3));
      expect(animateMock).toHaveBeenLastCalledWith(
        getItem("Gamma"),
        expect.objectContaining({ duration: 300, opacity: [0.2, 1] }),
      );
    });
  });

  it("ignores stale exit completion after an item rapidly re-enters", () => {
    const alpha = projects.slice(0, 1);
    const view = render(
      <StaggeredList getKey={(project: Project) => project.id} items={alpha}>
        {(project) => project.name}
      </StaggeredList>,
    );

    act(() => {
      getAnimationParameters(0).onComplete?.();
    });
    animateMock.mockClear();

    view.rerender(
      <StaggeredList getKey={(project: Project) => project.id} items={[]}>
        {(project) => project.name}
      </StaggeredList>,
    );
    const staleExitComplete = getAnimationParameters(0).onComplete;

    view.rerender(
      <StaggeredList getKey={(project: Project) => project.id} items={alpha}>
        {(project) => project.name}
      </StaggeredList>,
    );

    act(() => {
      staleExitComplete?.();
    });

    expect(view.getByText("Alpha").closest("li")?.dataset["state"]).toBe("entering");
    expect(view.getAllByRole("listitem")).toHaveLength(1);
  });

  it("rejects duplicate item keys", () => {
    expect(() =>
      render(
        <StaggeredList getKey={() => "duplicate"} items={projects.slice(0, 2)}>
          {(project) => project.name}
        </StaggeredList>,
      ),
    ).toThrow("StaggeredList received a duplicate key: duplicate");
  });

  it("renders semantic list markup on the server", () => {
    const html = renderToString(
      <StaggeredList as="ol" getKey={(project: Project) => project.id} items={projects.slice(0, 2)}>
        {(project) => <span>{project.name}</span>}
      </StaggeredList>,
    );

    expect(html).toContain("<ol");
    expect(html).toContain("<li");
    expect(html).toContain("Alpha");
    expect(html).toContain("Beta");
    expect(animateMock).not.toHaveBeenCalled();
  });
});
