import type { Metadata } from "next";

import { PlaygroundLink } from "../../playground/playground-link";
import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { TextRevealDemo } from "./text-reveal-demo";

export const metadata: Metadata = {
  title: "Text Reveal | Easecraft",
  description: "Accessible line, word, and character reveal animations for React.",
};

const usageCode = `import { TextReveal } from "easecraft";

<TextReveal as="h2" split="words" preset="fade-rise">
  Motion should explain what changed.
</TextReveal>`;

const apiRows = [
  ["children", "string", "required", "Readable source text"],
  ["as", "HTML tag", '"span"', "Semantic host element"],
  ["split", '"lines" | "words" | "characters"', '"words"', "Animated unit"],
  ["preset", '"fade" | "rise" | "fade-rise"', '"fade-rise"', "Reveal behavior"],
  ["duration", "duration token | number", '"normal"', "Per-unit duration in ms"],
  ["distance", "distance token | number", '"medium"', "Spatial travel in px"],
  ["stagger", "stagger token | number", '"normal"', "Delay between units"],
  ["easing", "easing token | string", '"enter"', "Anime.js easing"],
  ["delay", "number", "0", "Initial delay in ms"],
  [
    "onComplete",
    "() => void",
    "none",
    "Notifies once per reveal, without waiting for a frame in reduced motion",
  ],
] as const;

export default function TextRevealPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Text</p>
            <h1 className="doc-title" id="component-title">
              Text Reveal
            </h1>
          </div>
          <div className="doc-intro">
            <p className="doc-lead">
              Reveal text by line, word, or character while preserving one coherent accessible name
              and restoring the original markup on cleanup.
            </p>
            <PlaygroundLink component="text-reveal" />
          </div>
        </section>

        <TextRevealDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="text-reveal" />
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
              <dt>Screen readers</dt>
              <dd>Receive one hidden semantic clone; animated visual units are aria-hidden.</dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>Shows the complete text immediately without splitting or animation.</dd>
            </div>
            <div>
              <dt>Server rendering</dt>
              <dd>Outputs the original readable text before client-side enhancement.</dd>
            </div>
            <div>
              <dt>Cleanup</dt>
              <dd>Restores the original HTML and removes scoped animation styles.</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
