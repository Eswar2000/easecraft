// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, expect, it } from "vitest";

import { ComponentExplorer } from "./component-explorer";
import TextRevealPage from "./components/text-reveal/page";
import { CompositionExplorer } from "./compositions/composition-explorer";
import { CompositionPreview } from "./compositions/composition-preview";
import {
  changePlaygroundState,
  getDefaultPlaygroundState,
  viewFields,
} from "./playground/playground-state";
import { PlaygroundWorkbench } from "./playground/playground-workbench";

const stylesheet = document.createElement("style");

beforeAll(() => {
  // The same order as layout.tsx, then those of single pages.
  stylesheet.textContent = [
    "design-system/tokens.css",
    "globals.css",
    "design-system/patterns.css",
    "explorer/explorer.css",
    "playground/stages/stages.css",
    "playground/workbench.css",
  ]
    .map((path) => readFileSync(resolve(import.meta.dirname, path), "utf8"))
    .join("\n");
  document.head.append(stylesheet);
});

afterAll(() => {
  stylesheet.remove();
  document.body.replaceChildren();
});

function element(selector: string) {
  const match = document.querySelector<HTMLElement>(selector);
  if (!match) throw new Error(`Missing documentation element: ${selector}`);
  return match;
}

// jsdom leaves custom properties unresolved, including inherited surface overrides.
function value(style: CSSStyleDeclaration, property: string): string {
  const raw = style.getPropertyValue(property);
  const token = /^var\((--[\w-]+)\)$/u.exec(raw)?.[1];
  return token ? value(style, token) : raw;
}

function channels(color: string) {
  const style = document.createElement("span").style;
  style.color = color;
  const [red, green, blue, alpha = 1] = style.color.match(/[\d.]+/gu)?.map(Number) ?? [];
  if (red === undefined || green === undefined || blue === undefined) {
    throw new Error(`Expected an sRGB color, got ${color}`);
  }
  return { red, green, blue, alpha };
}

function linear(channel: number) {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function contrast(foreground: string, background: string, opacity = 1) {
  const fg = channels(foreground);
  const bg = channels(background);
  if (bg.alpha !== 1) throw new Error(`Expected an opaque background, got ${background}`);
  const alpha = fg.alpha * opacity;
  const blend = (channel: "red" | "green" | "blue") =>
    linear(fg[channel] * alpha + bg[channel] * (1 - alpha));
  const a = 0.2126 * blend("red") + 0.7152 * blend("green") + 0.0722 * blend("blue");
  const b = 0.2126 * linear(bg.red) + 0.7152 * linear(bg.green) + 0.0722 * linear(bg.blue);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function checkLabel(selector: string, background: string) {
  const style = getComputedStyle(element(selector));
  const size = value(style, "font-size");
  const pixels = Number.parseFloat(size) * (size.endsWith("rem") ? 16 : 1);
  expect(pixels, selector).toBeGreaterThanOrEqual(12);
  const ratio = contrast(value(style, "color"), background, Number(style.opacity));
  expect(ratio, selector).toBeGreaterThanOrEqual(4.5);
}

function checkFocus(selector: string, background: string, indicator = selector) {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
  element(selector).focus();
  const style = getComputedStyle(element(indicator));
  expect(style.outlineStyle, selector).not.toBe("none");
  expect(Number.parseFloat(style.outlineWidth), selector).toBeGreaterThanOrEqual(2);
  expect(contrast(value(style, "outline-color"), background), selector).toBeGreaterThanOrEqual(3);
}

it("keeps composition metadata and keyboard focus visible on paper and panels", () => {
  document.body.innerHTML = renderToStaticMarkup(<CompositionExplorer />);
  const paper = value(getComputedStyle(element(".site-shell")), "background-color");
  const panel = value(getComputedStyle(element(".composition-card")), "background");
  checkLabel(".eyebrow", paper);
  checkLabel(".card-meta [data-status]", panel);
  checkFocus(".brand", paper);
  checkFocus(".motion-switch input", paper, ".motion-switch span");
});

it("keeps the component index, its headings and keyboard focus visible", () => {
  document.body.innerHTML = renderToStaticMarkup(<ComponentExplorer />);
  const page = value(getComputedStyle(element(".doc-page")), "background");
  const open = ".sheet-row[aria-current]";
  checkLabel(".sheet-row:not([aria-current]) strong + span", page);
  checkLabel(`${open} strong + span`, value(getComputedStyle(element(open)), "background"));
  const heading = value(getComputedStyle(element(".sheet-group > h2")), "background");
  const title = value(getComputedStyle(element(".stage-header")), "background");
  // Both have to stand apart from the rows and the demo, which are on the page's own color.
  expect(contrast(heading, page)).toBeGreaterThanOrEqual(3);
  expect(contrast(title, page)).toBeGreaterThanOrEqual(3);
  checkLabel(".sheet-group > h2", heading);
  checkLabel(".stage-header p", title);
  checkFocus(".stage-header .doc-link", title);
  checkFocus(".sheet-search", page);
  checkFocus(".stage .doc-switch input", page, ".stage .doc-switch span");
});

it("keeps pattern labels, code and focus visible on every surface of a migrated page", () => {
  document.body.innerHTML = renderToStaticMarkup(<TextRevealPage />);
  const page = value(getComputedStyle(element(".doc-page")), "background");
  const panel = value(getComputedStyle(element(".doc-preview")), "background");
  const code = value(getComputedStyle(element(".doc-code")), "background");
  checkLabel(".doc-header .doc-label", page);
  checkLabel(".doc-table td code", page);
  checkLabel(".composition-dependency-list dd", page);
  checkLabel(".composition-plan-heading .composition-copy-button", page);
  checkLabel(".doc-field", panel);
  checkLabel(".doc-code pre", code);
  checkFocus(".doc-button", panel);
  checkFocus(".doc-switch input", panel, ".doc-switch span");
  checkFocus(".composition-command-block .composition-copy-button", code);
});

it("scrolls keyboard focus and its ring clear of the sticky header at any text size", () => {
  document.body.innerHTML = renderToStaticMarkup(<ComponentExplorer />);
  const header = value(getComputedStyle(element(".site-header")), "min-height");
  const offset = value(getComputedStyle(document.documentElement), "scroll-padding-block");
  const ring = 6 / 16;

  expect(header).toMatch(/^[\d.]+rem$/u);
  // Only em will do: WebKit counts rem on html as 16px whatever the text size.
  expect(offset).toMatch(/^[\d.]+em /u);
  expect(Number.parseFloat(offset)).toBeGreaterThanOrEqual(Number.parseFloat(header) + ring);
});

it("drops that offset while the menu button has focus, so closing the menu keeps the page still", () => {
  document.body.innerHTML = renderToStaticMarkup(<ComponentExplorer />);
  element(".site-menu-trigger").focus();

  expect(value(getComputedStyle(document.documentElement), "scroll-padding-top")).toBe("0px");
});

it.each([
  [".doc-display", <TextRevealPage key="page" />],
  [".sentence .doc-display", <ComponentExplorer key="explorer" />],
  [
    ".bench-sentence .doc-display",
    <PlaygroundWorkbench
      initialState={getDefaultPlaygroundState("text-reveal")}
      key="playground"
    />,
  ],
])("leaves %s room inside the boxes TextReveal clips it to", (selector, page) => {
  document.body.innerHTML = renderToStaticMarkup(page);
  const style = getComputedStyle(element(selector));
  // Negative tracking cuts the right edge off glyphs; tighter leading cuts descenders.
  const tracking = Number.parseFloat(value(style, "letter-spacing")) || 0;
  expect(tracking).toBeGreaterThanOrEqual(0);
  expect(Number.parseFloat(value(style, "line-height"))).toBeGreaterThanOrEqual(1.05);
});

it("brings the marker of the timing chart to rest inside it", () => {
  const run = [...(stylesheet.sheet?.cssRules ?? [])].find(
    (rule): rule is CSSKeyframesRule =>
      "findRule" in rule && "name" in rule && rule.name === "bench-run",
  );

  // It stays where this leaves it. Outside, even unseen, it would make the page wider than the window.
  expect(run?.findRule("to")?.style.opacity).toBe("0");
  expect(run?.findRule("to")?.style.transform).toBe("");
});

it("preserves readable feature states on both light and recommended pricing plans", () => {
  document.body.innerHTML = renderToStaticMarkup(
    <CompositionPreview slug="animated-pricing-comparison" />,
  );
  const recommended = '.composition-pricing-plan[data-recommended="true"]';
  const paper = value(getComputedStyle(element(".composition-pricing-plan")), "background");
  const ink = value(getComputedStyle(element(recommended)), "background");
  checkLabel('.composition-pricing-feature[data-included="false"]', paper);
  checkLabel(`${recommended} .composition-pricing-feature`, ink);
  checkFocus(`${recommended} .composition-pricing-action`, ink);
});

it.each(viewFields.contrast.options)(
  "keeps the settings, the code and a stage on %s legible",
  (contrast) => {
    const state = changePlaygroundState(getDefaultPlaygroundState("filter-grid"), {
      columns: 3,
      contrast,
    });
    document.body.innerHTML = renderToStaticMarkup(<PlaygroundWorkbench initialState={state} />);
    const page = value(getComputedStyle(document.documentElement), "--color-page");
    const code = value(getComputedStyle(element(".bench-code")), "background");
    const stage = value(getComputedStyle(element(".bench-canvas")), "--color-surface-secondary");
    checkLabel(".bench-hint", page);
    checkLabel(".bench-group-count", page);
    checkLabel(".bench-chart li p span", page);
    checkLabel(".bench-source pre", code);
    checkLabel(".bench-code-note", code);
    checkLabel(".bench-grid-count", stage);
    checkLabel(".bench-grid-cells small", stage);
    checkFocus(".bench-range input", page);
    checkFocus('.bench-group [aria-expanded="false"]', page);
    checkFocus(".bench-code .doc-button", code);
    checkFocus('.bench-canvas .doc-segmented [aria-pressed="false"]', stage);
  },
);
