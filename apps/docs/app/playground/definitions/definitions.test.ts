import { componentSlugs } from "easecraft-registry";
import { describe, expect, it } from "vitest";

import { getStandard, readField } from "../fields";
import { generatePlaygroundCode } from "../playground-code";
import { getExtreme } from "../playground-fixtures";
import {
  changePlaygroundState,
  getActiveFields,
  getDefaultPlaygroundState,
  getDefinition,
  viewFields,
} from "../playground-state";
import { getTrackEnd } from "./definition";

describe.each(componentSlugs)("definition of %s", (slug) => {
  const { fields, groups } = getDefinition(slug);
  const standard = getDefaultPlaygroundState(slug);

  it("shows every field in one group, under a name that links have free", () => {
    expect(groups.flatMap((group) => group.fields).sort()).toEqual(Object.keys(fields).sort());
    expect(
      Object.keys(fields).filter((name) =>
        [...Object.keys(viewFields), "component", "v", "version"].includes(name),
      ),
    ).toEqual([]);
  });

  it("starts from values that the fields themselves allow", () => {
    for (const [name, field] of Object.entries(fields)) {
      expect(readField(field, field.fallback), name).toEqual(field.fallback);
      const own = getStandard(field);
      expect(own === undefined ? own : readField(field, own), name).toEqual(own);
    }
  });

  it.each(Object.keys(fields))("does something in the code with %s", (name) => {
    const field = fields[name];
    if (!field) throw new Error(`Missing ${name}`);
    const code = [false, true].map((last) =>
      generatePlaygroundCode(changePlaygroundState(standard, { [name]: getExtreme(field, last) })),
    );

    expect(new Set([...code, generatePlaygroundCode(standard)]).size).toBeGreaterThan(1);
  });
});

it("leaves out what has no effect with the other settings", () => {
  const fading = changePlaygroundState(getDefaultPlaygroundState("text-reveal"), {
    distance: 40,
    preset: "fade",
  });
  expect(getActiveFields(fading)).not.toHaveProperty("distance");
  expect(generatePlaygroundCode(fading)).not.toContain("distance");

  const many = changePlaygroundState(getDefaultPlaygroundState("animated-accordion"), {
    accordionMode: "multiple",
    collapsible: false,
  });
  expect(getActiveFields(many)).not.toHaveProperty("collapsible");
  expect(generatePlaygroundCode(many)).not.toContain("collapsible");
});

it("times the months that really move, and what moves first when Replay changes the filter", () => {
  const chart = (filter: string) =>
    getDefinition("filter-grid")
      .tracks(changePlaygroundState(getDefaultPlaygroundState("filter-grid"), { filter }), {
        lines: 1,
      })
      .map(({ label, leads, start, turns }) => [label, leads, turns?.count ?? start]);

  // From all twelve to the four with 30 days, so eight leave, 60 ms apart for 180 ms each.
  expect(chart("all")).toEqual([
    ["New ones come in", false, 8],
    ["Others leave", true, 8],
    ["The rest close up", true, 180 + 7 * 60],
  ]);
  // From the seven with 31 days to all twelve, so five come in.
  expect(chart("31")).toMatchObject([
    ["New ones come in", true, 5],
    ["Others leave", false, 5],
    ["The rest close up", false, 180 + 4 * 60],
  ]);
});

it("times turns the way the components do, which never exceed the maximum delay", () => {
  const state = changePlaygroundState(getDefaultPlaygroundState("staggered-list"), {
    delay: 100,
    duration: 400,
    maxDelay: 500,
    stagger: 200,
  });
  const [entry] = getDefinition("staggered-list").tracks(state, { lines: 1 });
  if (!entry) throw new Error("Missing the entry");

  // Six items have five gaps, so each of them gets a fifth of the 500 ms.
  expect(entry.turns).toMatchObject({ count: 6, interval: 100 });
  expect(getTrackEnd(entry)).toBe(100 + 500 + 400);
});
