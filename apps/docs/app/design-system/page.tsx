import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";

import { TextRevealDemo } from "../components/text-reveal/text-reveal-demo";
import { SiteHeader } from "../site-header";
import "./reference.css";
import { themes, type Theme } from "../theme/theme";
import {
  contrastPairs,
  contrastRatio,
  parseThemeTokens,
  parseTokenGroups,
  resolveToken,
} from "./tokens";

export const metadata: Metadata = {
  title: "Design system | Easecraft",
  description: "Internal reference for the documentation's visual language.",
  robots: { follow: false, index: false },
};

const readStyles = (path: string) => readFileSync(join(process.cwd(), "app", path), "utf8");

const tokenStyles = readStyles("design-system/tokens.css");
const groups = parseTokenGroups(tokenStyles);
const values = {
  light: parseThemeTokens(tokenStyles, "light"),
  dark: parseThemeTokens(tokenStyles, "dark"),
} satisfies Record<Theme, unknown>;
const resolve = (name: string, theme: Theme = "light") =>
  resolveToken(values[theme], `var(${name})`);
const withPrefix = (...prefixes: readonly string[]) =>
  [...values.light.keys()].filter((name) => prefixes.some((prefix) => name.startsWith(prefix)));

/* Show pointer and keyboard states side by side by re-targeting the real rules, not copying them. */
const forcedStateStyles = ["globals.css", "design-system/patterns.css"]
  .flatMap(
    (path) =>
      readStyles(path)
        .replace(/\/\*[\s\S]*?\*\//gu, "")
        .match(/[^{}]*:(?:hover|active|focus-visible)[^{}]*\{[^{}]*\}/gu) ?? [],
  )
  .join("")
  .replace(/:(hover|active|focus-visible)/gu, '[data-force="$1"]');

const cssVariables = (variables: Readonly<Record<`--${string}`, string>>) =>
  variables as CSSProperties;

const principles = [
  ["The page is paper", "Ruled grid appears only on a stage, where something moves."],
  [
    "Dark is its own palette",
    "Surfaces lighten as they rise. Yellow deepens to an olive that light type can sit on, and filled controls turn light. Code stays dark in both.",
  ],
  [
    "Rule weight is hierarchy",
    "A heavy rule opens a section, a fine rule frames an object, a pale rule separates rows.",
  ],
  [
    "Each accent has one job",
    "Vermilion points: to a pressed control, a link, the current page or a starting point. Cyan draws guides, and the focus ring on ink. Yellow means under the pointer, switched on, or lifted. Filled buttons are ink.",
  ],
  [
    "Type has three voices",
    "Bricolage Grotesque speaks, Source Sans 3 explains, IBM Plex Mono measures.",
  ],
] as const;

const typeSpecimens: Readonly<Record<string, ReactNode>> = {
  "--text-display": <p className="doc-display">Explain what changed</p>,
  "--text-page": <p className="doc-title">Text Reveal</p>,
  "--text-section": <p className="doc-section-title">Accessibility</p>,
  "--text-lead": <p className="doc-lead">Reveal text by line, word, or character.</p>,
  "--text-body": <span>Restores the original HTML and removes scoped animation styles.</span>,
  "--text-supporting": (
    <span style={{ fontSize: "var(--text-supporting)" }}>Per-unit duration in ms</span>
  ),
  "--text-code": <code style={{ fontSize: "var(--text-code)" }}>{'split="words"'}</code>,
  "--text-label": <p className="doc-label">Component / Text</p>,
};

const states = [
  ["Rest"],
  ["Hover", "hover"],
  ["Pressed", "active"],
  ["Focus", "focus-visible"],
  ["On"],
  ["Disabled"],
] as const;
type StateName = (typeof states)[number][0];

const controls: readonly (readonly [
  name: string,
  render: (state: StateName, force?: string) => ReactNode,
])[] = [
  [
    "Primary button",
    (state, force) =>
      state !== "On" && (
        <button
          className="doc-button doc-button-primary"
          data-force={force}
          disabled={state === "Disabled"}
          type="button"
        >
          Replay
        </button>
      ),
  ],
  [
    "Secondary button",
    (state, force) => (
      <button
        aria-pressed={state === "On" ? true : undefined}
        className="doc-button"
        data-force={force}
        disabled={state === "Disabled"}
        type="button"
      >
        Copy all
      </button>
    ),
  ],
  [
    "Segmented choice",
    (state, force) =>
      state !== "Disabled" && (
        <div className="doc-segmented">
          <button aria-pressed={state === "On"} data-force={force} type="button">
            Words
          </button>
        </div>
      ),
  ],
  [
    "Switch",
    (state, force) =>
      state !== "Pressed" && (
        <label className="doc-switch" data-force={force === "hover" ? force : undefined}>
          <input
            data-force={force}
            defaultChecked={state === "On"}
            disabled={state === "Disabled"}
            type="checkbox"
          />
          <span aria-hidden="true" />
          Loop
        </label>
      ),
  ],
  [
    "Navigation item",
    (state, force) =>
      state !== "Pressed" &&
      state !== "Disabled" && (
        <a
          aria-current={state === "On" ? "page" : undefined}
          className="doc-nav-item"
          data-force={force}
          href="#states"
        >
          Playground
        </a>
      ),
  ],
  [
    "Text link",
    (state, force) =>
      state !== "Pressed" &&
      state !== "On" &&
      state !== "Disabled" && (
        <a className="doc-link" data-force={force} href="#states">
          Read the API
        </a>
      ),
  ],
];

const breakpoints = [
  [
    "Above 1040px",
    "Headings sit in a margin column beside their content. Links show in the header.",
  ],
  ["1040px and below", "Sections stack under their headings. Links move into the menu."],
  [
    "700px and below",
    "Paired columns stack, controls fill the width and grow to 44px, and tables scroll with their first column pinned.",
  ],
] as const;

function Section({
  children,
  id,
  title,
}: {
  readonly children: ReactNode;
  readonly id: string;
  readonly title: string;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="doc-section" id={id}>
      <h2 className="doc-section-title" id={`${id}-title`}>
        {title}
      </h2>
      <div className="reference-stack">{children}</div>
    </section>
  );
}

function TokenRows({
  names,
  render,
}: {
  readonly names: readonly string[];
  readonly render: (name: string) => ReactNode;
}) {
  return (
    <ul className="reference-rows">
      {names.map((name) => (
        <li key={name}>
          <div>
            <code>{name}</code>
            <code>{resolve(name)}</code>
          </div>
          {render(name)}
        </li>
      ))}
    </ul>
  );
}

export default function DesignSystemPage() {
  return (
    <div className="site-shell doc-page">
      <style dangerouslySetInnerHTML={{ __html: forcedStateStyles }} />
      <SiteHeader page="reference" />

      <main className="doc-main">
        <section aria-labelledby="reference-title" className="doc-header">
          <div>
            <p className="doc-label">Internal reference</p>
            <h1 className="doc-title" id="reference-title">
              Design system
            </h1>
          </div>
          <p className="doc-lead">
            How the documentation looks, read straight from its stylesheets. The published packages
            ship none of it. See it applied on{" "}
            <a className="doc-link" href="/components/text-reveal">
              Text Reveal
            </a>
            .
          </p>
        </section>

        <Section id="principles" title="Principles">
          <dl className="doc-notes">
            {principles.map(([term, description]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="color" title="Color">
          {groups
            .filter(({ tokens }) => tokens.some(({ name }) => /^--(?:color-|ink$)/u.test(name)))
            .map(({ note, title, tokens }) => (
              <div key={title}>
                <h3>{title}</h3>
                {note ? <p>{note}</p> : null}
                <ul className="reference-swatches">
                  {tokens.map(({ name }) => (
                    <li key={name} style={cssVariables({ "--swatch": `var(${name})` })}>
                      <code>{name}</code>
                      {themes.map((theme) => (
                        <span key={theme}>
                          {theme} <code>{resolve(name, theme)}</code>
                        </span>
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          <div aria-labelledby="contrast-title" className="doc-table-wrap" role="group">
            <h3 id="contrast-title">Contrast</h3>
            <p>
              Type holds at least 4.5:1. Control edges, focus rings and marks hold 3:1. Each chip
              gives Light first, then Dark.
            </p>
            <table className="doc-table">
              <thead>
                <tr>
                  <th scope="col">Foreground</th>
                  <th scope="col">Needs</th>
                  <th scope="col">Measured on each background it is used with</th>
                </tr>
              </thead>
              <tbody>
                {contrastPairs.map(({ backgrounds, foreground, minimum }) => (
                  <tr key={foreground}>
                    <th scope="row">
                      <code>{foreground}</code>
                    </th>
                    <td>{minimum}:1</td>
                    <td>
                      {backgrounds.map((background) => (
                        <span
                          className="reference-chip"
                          key={background}
                          style={{
                            background: `var(${background})`,
                            ...(minimum === 3
                              ? {
                                  borderColor: `var(${foreground})`,
                                  ...(/-(?:surface-inverse|band)$/u.test(background) && {
                                    color: "var(--color-text-inverse)",
                                  }),
                                }
                              : { color: `var(${foreground})` }),
                          }}
                          title={background}
                        >
                          {background.replace("--color-", "")}{" "}
                          {themes
                            .map((theme) =>
                              contrastRatio(
                                resolve(foreground, theme),
                                resolve(background, theme),
                              ).toFixed(1),
                            )
                            .join(" / ")}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="type" title="Type">
          <TokenRows names={withPrefix("--text-")} render={(name) => typeSpecimens[name]} />
          <div>
            <h3>Families, weight, leading and tracking</h3>
            <TokenRows
              names={withPrefix("--font-", "--weight-", "--leading-", "--tracking-")}
              render={(name) => {
                const property = {
                  font: "fontFamily",
                  leading: "lineHeight",
                  tracking: "letterSpacing",
                  weight: "fontWeight",
                }[name.split("-")[2] ?? ""];
                return property ? (
                  <span className="reference-sample" style={{ [property]: `var(${name})` }}>
                    Motion should explain what changed, and then get out of the way of the reader.
                  </span>
                ) : null;
              }}
            />
          </div>
        </Section>

        <Section id="space" title="Space">
          <TokenRows
            names={withPrefix("--space-")}
            render={(name) => (
              <span className="reference-bar" style={cssVariables({ "--bar": `var(${name})` })} />
            )}
          />
        </Section>

        <Section id="shape" title="Shape">
          <TokenRows
            names={withPrefix("--rule-")}
            render={(name) => (
              <span className="reference-rule" style={cssVariables({ "--rule": `var(${name})` })} />
            )}
          />
          <TokenRows
            names={withPrefix("--radius-", "--elevation-")}
            render={(name) => (
              <span
                className="reference-shape"
                style={{
                  [name.startsWith("--radius") ? "borderRadius" : "boxShadow"]: `var(${name})`,
                }}
              />
            )}
          />
        </Section>

        <Section id="states" title="States">
          <p>
            Each row uses the real rules with the state held on. For live controls, use the preview
            below.
          </p>
          <div aria-labelledby="states-title" className="doc-table-wrap" role="group">
            <table className="doc-table reference-states">
              <thead>
                <tr>
                  <th scope="col">Control</th>
                  {states.map(([state]) => (
                    <th key={state} scope="col">
                      {state}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {controls.map(([name, render]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {states.map(([state, force]) => (
                      <td key={state}>
                        <div inert>{render(state, force)}</div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="surfaces" title="Surfaces">
          <div>
            <h3>Interactive preview</h3>
            <p>
              Controls above, a ruled stage below. The vermilion marker is where content starts.
            </p>
          </div>
          <TextRevealDemo />
          <div>
            <h3>Specimen</h3>
            <p>One lifted object per stage, for components that have a surface of their own.</p>
          </div>
          <div className="doc-preview">
            <div className="doc-stage">
              <p className="doc-label">Preview / static</p>
              <div className="doc-specimen reference-specimen">
                <p>
                  <strong>Ready for review</strong>
                </p>
                <p>The component under inspection sits here.</p>
              </div>
            </div>
          </div>
          <figure className="doc-code">
            <figcaption className="doc-label" id="code-caption">
              Code surface
            </figcaption>
            <pre aria-labelledby="code-caption" role="group">
              <code>{`<section className="doc-section" aria-labelledby="usage-title">
  <h2 className="doc-section-title" id="usage-title">Use it</h2>
  <figure className="doc-code">…</figure>
</section>`}</code>
            </pre>
          </figure>
        </Section>

        <Section id="layout" title="Layout">
          <div>
            <h3>Widths, drawn at one fifth</h3>
            <TokenRows
              names={withPrefix("--width-")}
              render={(name) => (
                <span
                  className="reference-bar"
                  style={cssVariables({ "--bar": `calc(var(${name}) / 5)` })}
                />
              )}
            />
          </div>
          <div>
            <h3>Heights and grid, actual size</h3>
            <TokenRows
              names={withPrefix("--height-", "--grid-")}
              render={(name) => (
                <span className="reference-bar" style={cssVariables({ "--bar": `var(${name})` })} />
              )}
            />
          </div>
          <div aria-labelledby="breakpoints-title" className="doc-table-wrap" role="group">
            <h3 id="breakpoints-title">Breakpoints</h3>
            <table className="doc-table">
              <thead>
                <tr>
                  <th scope="col">Viewport</th>
                  <th scope="col">What changes</th>
                </tr>
              </thead>
              <tbody>
                {breakpoints.map(([viewport, change]) => (
                  <tr key={viewport}>
                    <th scope="row">{viewport}</th>
                    <td>{change}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </main>
    </div>
  );
}
