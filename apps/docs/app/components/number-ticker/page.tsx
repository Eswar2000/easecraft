import type { Metadata } from "next";

import { PlaygroundLink } from "../../playground/playground-link";
import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { NumberTickerDemo } from "./number-ticker-demo";

export const metadata: Metadata = {
  title: "Number Ticker | Easecraft",
  description: "Accessible, locale-aware animated numbers for React.",
};

const usageCode = `import { NumberTicker } from "easecraft";

// Keeps decimals out while it counts.
const wholeNumbers = { maximumFractionDigits: 0 };

<NumberTicker
  announce="polite"
  formatOptions={wholeNumbers}
  locale="en-US"
  prefix="$"
  value={12480}
/>`;

const apiRows = [
  ["value", "number", "required", "Final semantic and visual value"],
  ["from", "number", "0", "Initial value on mount"],
  ["as", "HTML tag", '"span"', "Semantic host element"],
  ["locale", "Intl locale", "runtime default", "Locale-aware formatting"],
  ["formatOptions", "Intl.NumberFormatOptions", "none", "Number formatting rules"],
  ["prefix / suffix", "string", '""', "Text around the formatted number"],
  ["duration", "duration token | number", '"normal"', "Transition duration in ms"],
  ["easing", "easing token | string", '"move"', "Anime.js easing"],
  ["delay", "number", "0", "Initial delay in ms"],
  ["announce", '"off" | "polite" | "assertive"', '"off"', "Live-region priority"],
  ["onComplete", "(value) => void", "none", "Final-value notification"],
] as const;

export default function NumberTickerPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Feedback</p>
            <h1 className="doc-title" id="component-title">
              Number Ticker
            </h1>
          </div>
          <div className="doc-intro">
            <p className="doc-lead">
              Animate changing values without exposing every intermediate frame to assistive
              technology. Formatting stays locale-aware and rapid updates continue from the last
              painted value.
            </p>
            <PlaygroundLink component="number-ticker" />
          </div>
        </section>

        <NumberTickerDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="number-ticker" />
        </div>

        <section className="doc-section" aria-labelledby="usage-title">
          <h2 className="doc-section-title" id="usage-title">
            Use it
          </h2>
          <figure className="doc-code">
            <figcaption className="doc-label" id="usage-caption">
              Package usage
            </figcaption>
            <pre aria-labelledby="usage-caption" role="group">
              <code>{usageCode}</code>
            </pre>
          </figure>
        </section>

        <section className="doc-section" id="api" aria-labelledby="api-title">
          <h2 className="doc-section-title" id="api-title">
            API
          </h2>
          <div aria-labelledby="api-title" className="doc-table-wrap" role="group">
            <table className="doc-table">
              <thead>
                <tr>
                  <th scope="col">Prop</th>
                  <th scope="col">Type</th>
                  <th scope="col">Default</th>
                  <th scope="col">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {apiRows.map(([prop, type, defaultValue, purpose]) => (
                  <tr key={prop}>
                    <th scope="row">
                      <code>{prop}</code>
                    </th>
                    <td>
                      <code>{type}</code>
                    </td>
                    <td>
                      <code>{defaultValue}</code>
                    </td>
                    <td>{purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="doc-section" id="accessibility" aria-labelledby="accessibility-title">
          <h2 className="doc-section-title" id="accessibility-title">
            Accessibility
          </h2>
          <dl className="doc-notes">
            <div>
              <dt>Semantic value</dt>
              <dd>The hidden accessible node always contains the final formatted target.</dd>
            </div>
            <div>
              <dt>Announcements</dt>
              <dd>Off by default; polite or assertive modes announce only target changes.</dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>Updates immediately without creating an animation.</dd>
            </div>
            <div>
              <dt>Rapid updates</dt>
              <dd>New targets continue from the last visual frame instead of restarting.</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
