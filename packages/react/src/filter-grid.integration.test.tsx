import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FilterGrid } from "./filter-grid.js";

const items = [
  { id: 1, name: "Alpha" },
  { id: 2, name: "Beta" },
] as const;

const filters = [{ label: "All", matches: () => true, value: "all" }] as const;

afterEach(() => {
  cleanup();
});

describe("FilterGrid integration", () => {
  it("fades every item in or out once when one filter replaces another", async () => {
    const renderGrid = (value: string) => (
      <FilterGrid
        duration={120}
        exitDuration={30}
        filters={items.map(({ name }) => ({
          label: name,
          matches: (item: (typeof items)[number]) => item.name === name,
          value: name,
        }))}
        getKey={(item) => item.id}
        interval={0}
        items={items}
        value={value}
      >
        {(item) => <i>{item.name}</i>}
      </FilterGrid>
    );
    const view = render(renderGrid("Alpha"));
    const getItem = (name: string) => view.queryByText(name, { selector: "i" })?.closest("li");
    const getOpacity = (name: string) => {
      const opacity = getItem(name)?.style.opacity;

      return opacity ? Number(opacity) : 1;
    };
    await waitFor(() => {
      expect(getItem("Alpha")?.dataset["state"]).toBe("present");
    });

    view.rerender(renderGrid("Beta"));
    const alpha: number[] = [];
    const beta: number[] = [];

    while (getItem("Alpha") && beta.length < 200) {
      alpha.push(getOpacity("Alpha"));
      beta.push(getOpacity("Beta"));
      await act(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              resolve();
            });
          }),
      );
    }

    expect(beta[0]).toBe(0);
    expect(beta).toEqual([...beta].sort((first, second) => first - second));
    expect(alpha).toEqual([...alpha].sort((first, second) => second - first));
    expect(getItem("Beta")?.dataset["state"]).toBe("present");
  });

  it("restores in-flight grid item styles when its Anime.js scope reverts", async () => {
    const view = render(
      <FilterGrid duration={10_000} filters={filters} getKey={(item) => item.id} items={items}>
        {(item) => item.name}
      </FilterGrid>,
    );
    const item = view.getByText("Alpha").closest("li");

    if (!item) {
      throw new Error("Expected the first grid item");
    }

    await waitFor(() => {
      expect(item.style.opacity).not.toBe("");
    });

    view.unmount();

    await waitFor(() => {
      expect(item.style.opacity).toBe("");
      expect(item.style.transform).toBe("");
    });
  });
});
