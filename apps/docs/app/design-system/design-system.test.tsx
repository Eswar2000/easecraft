import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import DesignSystemPage from "./page";
import { themePageColors, themes } from "../theme/theme";
import {
  contrastPairs,
  contrastRatio,
  parseThemeTokens,
  parseTokenGroups,
  resolveToken,
} from "./tokens";

const app = resolve(import.meta.dirname, "..");
const read = (path: string) => readFileSync(resolve(app, path), "utf8");
const stylesheets = readdirSync(app, { encoding: "utf8", recursive: true })
  .filter((path) => path.endsWith(".css"))
  .map((path) => ({ css: read(path).replace(/\/\*[\s\S]*?\*\//gu, ""), path }));

const tokens = read("design-system/tokens.css");
const groups = parseTokenGroups(tokens);
const values = parseThemeTokens(tokens, "light");

it("defines only tokens that styles read", () => {
  // The reference page displays every token, so it does not count as a reader.
  const styles = stylesheets
    .filter(({ path }) => !path.endsWith("reference.css"))
    .map(({ css }) => css)
    .join("\n");

  expect(values.size).toBeGreaterThan(0);
  expect([...values.keys()].filter((name) => !styles.includes(`var(${name})`))).toEqual([]);
});

it("keeps every solid color in tokens.css", () => {
  expect(
    stylesheets
      .filter(({ path }) => !path.endsWith("tokens.css"))
      .flatMap(({ css, path }) =>
        (css.match(/#[\da-f]{3,8}\b|rgb\([^/)]*\)/giu) ?? []).map((color) => `${path}: ${color}`),
      ),
  ).toEqual([]);
});

it("loads fonts only from this repository, so builds work offline", () => {
  expect(
    readdirSync(app, { encoding: "utf8", recursive: true })
      .filter((path) => /\.(?:css|tsx?)$/u.test(path) && !path.includes(".test."))
      .filter((path) =>
        /from "next\/font\/google"|fonts\.(?:googleapis|gstatic)\.com/u.test(read(path)),
      ),
  ).toEqual([]);
});

it("changes the page in the dark theme and adds no token that only dark has", () => {
  const dark = parseThemeTokens(tokens, "dark");

  expect([...dark.keys()].filter((name) => !values.has(name))).toEqual([]);
  expect(resolveToken(dark, "var(--color-page)")).not.toBe(
    resolveToken(values, "var(--color-page)"),
  );
});

it.each(themes)("paints the browser around the %s page in the page's own color", (theme) => {
  expect(resolveToken(parseThemeTokens(tokens, theme), "var(--color-page)")).toBe(
    themePageColors[theme],
  );
});

it.each(themes.flatMap((theme) => contrastPairs.map((pair) => ({ ...pair, theme }))))(
  "holds $minimum:1 in $theme for $foreground on each background it is used with",
  ({ backgrounds, foreground, minimum, theme }) => {
    const themeValues = parseThemeTokens(tokens, theme);
    const color = (name: string) => resolveToken(themeValues, `var(${name})`);

    for (const background of backgrounds) {
      expect(
        contrastRatio(color(foreground), color(background)),
        background,
      ).toBeGreaterThanOrEqual(minimum);
    }
  },
);

it("shows every current token on the reference page and resolves its section links", () => {
  const html = renderToStaticMarkup(<DesignSystemPage />);
  const current = groups.filter(({ title }) => title !== "Compatibility");

  expect(
    current
      .flatMap(({ tokens }) => tokens)
      .filter(({ name }) => !html.includes(`<code>${name}</code>`)),
  ).toEqual([]);
  expect(
    [...html.matchAll(/href="#([\w-]+)"/gu)].filter(([, id = ""]) => !html.includes(`id="${id}"`)),
  ).toEqual([]);
});
