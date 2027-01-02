import { componentSlugs } from "easecraft-registry";
import { describe, expect, it } from "vitest";

import { writeField } from "./fields";
import { getExtremeState } from "./playground-fixtures";
import {
  buildPlaygroundShareUrl,
  decodePlaygroundSearchParams,
  decodePlaygroundStorage,
  encodePlaygroundSearchParams,
  getPlaygroundHref,
  serializePlaygroundStorage,
} from "./playground-persistence";
import {
  changePlaygroundState,
  getChangedFields,
  getDefaultPlaygroundState,
  getDefinition,
  parsePlaygroundState,
  toSettings,
} from "./playground-state";

const decode = (query: string) => decodePlaygroundSearchParams(new URLSearchParams(query));

describe("playground links", () => {
  it.each(componentSlugs)("open %s with its default example", (slug) => {
    const link = new URL(getPlaygroundHref(slug), "https://easecraft.dev");

    expect(link.pathname).toBe("/playground");
    expect(decodePlaygroundSearchParams(link.searchParams)).toEqual(
      getDefaultPlaygroundState(slug),
    );
  });

  it.each(componentSlugs)("bring every setting of %s back, as do sessions", (slug) => {
    for (const last of [false, true]) {
      const state = getExtremeState(slug, last);
      const query = encodePlaygroundSearchParams(state).toString();

      expect(decode(query)).toEqual(state);
      expect(decodePlaygroundStorage(serializePlaygroundStorage(state))).toEqual(state);
    }
  });

  it("only say what is not at its default", () => {
    const state = changePlaygroundState(getDefaultPlaygroundState("text-reveal"), {
      duration: 640,
      split: "characters",
    });

    expect(buildPlaygroundShareUrl(state, "https://easecraft.dev/old?debug=1#section")).toBe(
      "https://easecraft.dev/playground?v=1&component=text-reveal&split=characters&duration=640",
    );
  });

  // Links leave defaults out, so changing one of these changes what existing links show.
  it("rely on these defaults", () => {
    const defaults = componentSlugs.map((slug) => {
      const settings = toSettings(getDefaultPlaygroundState(slug));
      const written = Object.entries(getDefinition(slug).fields).flatMap(([name, field]) =>
        field.kind === "items" || field.kind === "text"
          ? []
          : [`${name}=${writeField(field, settings[name] ?? "", settings)}`],
      );
      return `${slug}: ${written.join(" ")}`;
    });

    expect(defaults).toEqual([
      "text-reveal: split=words duration=300 stagger=60 delay=0 preset=fade-rise distance=12 easing=enter",
      "number-ticker: from=0 value=12480 decimals=0 locale=en-US duration=600 delay=0 easing=move announce=polite",
      "staggered-list: stagger=60 maxDelay=600 order=forward delay=0 preset=fade-rise duration=300 distance=12 easing=enter exitDuration=180 exitEasing=exit reorderEasing=move",
      "animated-tabs: tab=0 duration=300 distance=4 easing=move panelEasing=enter orientation=horizontal activationMode=automatic loop=1",
      "motion-dialog: dismissible=1 place=center backdrop=52 duration=300 distance=12 easing=enter exitDuration=180 exitEasing=exit",
      "toast-stack: action=0 priority=polite position=top-right toastLimit=2 toastTimeout=10000 swipeDirection=right duration=300 distance=12 easing=enter exitDuration=180 exitEasing=exit reflowDuration=300 reflowEasing=move",
      "filter-grid: filter=all columns=4 gap=8 stagger=60 maxDelay=600 order=forward preset=fade-rise duration=300 distance=12 easing=enter exitDuration=180 exitEasing=exit reorderEasing=move",
      "scroll-reveal: threshold=0.25 revealMargin=-10 once=1 preset=fade-rise duration=300 delay=0 distance=12 easing=enter",
      "animated-accordion: accordionMode=single expanded=0 collapsible=1 duration=300 easing=enter exitDuration=180 exitEasing=exit",
    ]);
  });

  // These are links as the playground wrote them before its redesign.
  it.each([
    [
      "text-reveal&codeMode=token-override&duration=640&distance=12&easing=enter&reducedMotion=0&viewport=desktop&contrast=paper&delay=80&stagger=60&preset=fade-rise&split=characters",
      { codeMode: "token-override", delay: 80, duration: 640, split: "characters" },
    ],
    [
      "number-ticker&codeMode=package&duration=600&easing=move&reducedMotion=1&viewport=mobile&contrast=ink&delay=0&from=-250&value=18750&locale=de-DE&prefix=EUR+&suffix=+total&announce=assertive",
      {
        announce: "assertive",
        contrast: "ink",
        from: -250,
        locale: "de-DE",
        prefix: "EUR ",
        reducedMotion: true,
        suffix: " total",
        value: 18_750,
        viewport: "mobile",
      },
    ],
    [
      "animated-tabs&duration=300&distance=4&easing=move&activationMode=manual&orientation=vertical&loop=0&tab=metrics",
      { activationMode: "manual", loop: false, orientation: "vertical", tab: 2 },
    ],
    [
      "animated-accordion&duration=300&easing=enter&accordionMode=multiple&collapsible=0&expanded=lifecycle%2Cinterruption",
      { accordionMode: "multiple", collapsible: false, expanded: [0, 2] },
    ],
    [
      "toast-stack&duration=300&distance=12&easing=enter&toastLimit=3&toastTimeout=12000&swipeDirection=left&toasts=review%2Ctokens",
      { swipeDirection: "left", toastLimit: 3, toastTimeout: 12_000 },
    ],
    [
      "filter-grid&duration=300&distance=12&easing=enter&filter=archived&stagger=90&preset=rise&order=reverse",
      { filter: "longer", order: "reverse", preset: "rise", stagger: 90 },
    ],
    [
      "scroll-reveal&duration=300&distance=12&easing=enter&delay=80&preset=rise&once=0&threshold=0.4&revealMargin=late",
      { delay: 80, once: false, preset: "rise", revealMargin: -30, threshold: 0.4 },
    ],
  ])("still work from before the redesign: %s", (query, changes) => {
    const state = decode(`v=1&component=${query}`);
    if (!state) throw new Error("The link was rejected");

    expect(state).toMatchObject(changes);
    expect([...getChangedFields(state)].sort()).toEqual(Object.keys(changes).sort());
  });

  it("keep values within limits and ignore what they do not know", () => {
    expect(
      decode("v=1&component=text-reveal&duration=9999&distance=-4&stagger=bad&split=x&other=1"),
    ).toEqual({ ...getDefaultPlaygroundState("text-reveal"), distance: 0, duration: 1200 });
    expect(decode("v=1&component=animated-tabs&tab=7")).toEqual(
      getDefaultPlaygroundState("animated-tabs"),
    );
    expect(decode("v=1&component=staggered-list&items=%5B%5D")).toEqual(
      getDefaultPlaygroundState("staggered-list"),
    );
    expect(decode("v=1&component=animated-accordion&expanded=2,1")).toMatchObject({
      expanded: [2],
    });
  });

  it("read a repeated setting the same way on the server and in the browser", () => {
    const query = "v=1&component=text-reveal&duration=400&duration=800";
    const onServer = decodePlaygroundSearchParams({
      component: "text-reveal",
      duration: ["400", "800"],
      v: "1",
    });

    expect(onServer).toMatchObject({ duration: 400 });
    expect(decode(query)).toEqual(onServer);
  });

  it("are rejected with another version or an unknown component, like broken sessions", () => {
    expect(decode("v=2&component=text-reveal")).toBeUndefined();
    expect(decode("v=1")).toBeUndefined();
    expect(decode("v=1&component=unknown")).toBeUndefined();
    expect(decodePlaygroundStorage("not json")).toBeUndefined();
    expect(decodePlaygroundStorage('{"version":2,"component":"text-reveal"}')).toBeUndefined();
    expect(decodePlaygroundStorage('{"version":1}')).toBeUndefined();
  });
});

describe("playground settings", () => {
  it("do not come along from another component", () => {
    const state = parsePlaygroundState({
      ...getExtremeState("staggered-list", true),
      component: "motion-dialog",
    });

    expect(Object.keys(state).sort()).toEqual(
      Object.keys(getDefaultPlaygroundState("motion-dialog")).sort(),
    );
  });

  it("stay the same objects when another one changes, so that nothing restarts", () => {
    const before = getDefaultPlaygroundState("animated-tabs");
    const [first, second, third] = before.items;
    if (!first || !second || !third) throw new Error("Missing tabs");
    const items = [first, { ...second, title: "Cuts" }, third];
    const edited = changePlaygroundState(before, { items });

    expect(edited).toEqual({ ...before, items });
    expect(toSettings(edited)["items"]).toSatisfy(
      (now: typeof before.items) => now[0] === first && now[2] === third,
    );
  });

  it("move on from an item that is gone", () => {
    const tabs = getDefaultPlaygroundState("animated-tabs");
    expect(changePlaygroundState(tabs, { items: tabs.items.slice(1) })).toMatchObject({ tab: 1 });

    const panels = getDefaultPlaygroundState("animated-accordion");
    expect(changePlaygroundState(panels, { items: panels.items.slice(1) })).toMatchObject({
      expanded: [],
    });
  });

  it("keep the newest panel open when only one may be", () => {
    const panels = getDefaultPlaygroundState("animated-accordion");
    expect(changePlaygroundState(panels, { expanded: [2, 0] })).toMatchObject({ expanded: [2] });
    expect(
      changePlaygroundState(panels, { accordionMode: "multiple", expanded: [2, 0] }),
    ).toMatchObject({ expanded: [0, 2] });
  });
});
