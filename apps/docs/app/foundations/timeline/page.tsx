import type { Metadata } from "next";

import { TimelineDemo } from "./timeline-demo";

export const metadata: Metadata = {
  title: "Timeline | Easecraft",
  description: "Compose scoped, named Anime.js timeline steps with React playback controls.",
};

const usageCode = `import { Timeline, type TimelineSetup } from "easecraft";

const setup: TimelineSetup = ({ timeline, tokens }) => {
  timeline
    .label("intro", 0)
    .add("[data-step='title']", {
      duration: tokens.duration.normal,
      ease: tokens.easing.enter,
      opacity: [0, 1],
      y: [tokens.distance.medium, 0],
    }, "intro")
    .add("[data-step='summary']", {
      duration: tokens.duration.fast,
      opacity: [0, 1],
    }, "intro+=120");
};

<Timeline setup={setup}>
  {({ restart }) => (
    <>
      <h2 data-step="title">Motion with order.</h2>
      <p data-step="summary">Named positions keep transitions intentional.</p>
      <button onClick={restart}>Replay</button>
    </>
  )}
</Timeline>`;

const apiRows = [
  ["setup", "TimelineSetup", "required", "Build scoped labels and animation steps"],
  ["children", "ReactNode | (controls) => ReactNode", "none", "Static or controlled content"],
  ["as", "intrinsic HTML or SVG tag", '"div"', "Semantic host element"],
  ["autoplay", "boolean", "true", "Start after setup completes"],
  ["onComplete", "() => void", "none", "Sequence completion notification"],
] as const;

const controlRows = [
  ["play", "Start or resume forward playback"],
  ["pause", "Pause at the current time"],
  ["restart", "Return to the beginning and play"],
  ["reverse", "Toggle direction and play"],
  ["seek(time)", "Render a finite, non-negative millisecond position"],
] as const;

export default function TimelinePage() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Easecraft component explorer">
          <span className="brand-mark" aria-hidden="true">
            E
          </span>
          <span>Easecraft</span>
        </a>
        <nav aria-label="Foundation navigation">
          <a href="/#components">Components</a>
          <a href="#usage">Usage</a>
          <a href="#api">API</a>
          <a href="#accessibility">Accessibility</a>
        </nav>
        <span className="release-status">Implemented</span>
      </header>

      <main className="component-detail-main">
        <section className="component-detail-heading" aria-labelledby="foundation-title">
          <div>
            <p className="eyebrow">Foundation / Orchestration</p>
            <h1 id="foundation-title">Timeline</h1>
          </div>
          <p>
            Compose named Anime.js steps inside one React-owned scope, then control playback without
            leaking the underlying timeline instance.
          </p>
        </section>

        <TimelineDemo />

        <section className="component-doc-band usage-band" id="usage" aria-labelledby="usage-title">
          <div>
            <p className="eyebrow">Package usage</p>
            <h2 id="usage-title">Use it</h2>
          </div>
          <pre>
            <code>{usageCode}</code>
          </pre>
        </section>

        <section className="component-doc-band" id="api" aria-labelledby="api-title">
          <div>
            <p className="eyebrow">Typed contract</p>
            <h2 id="api-title">API</h2>
          </div>
          <div className="api-table-wrap">
            <table>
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
                    <th scope="row">{prop}</th>
                    <td>{type}</td>
                    <td>{defaultValue}</td>
                    <td>{purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <table className="timeline-control-table">
              <thead>
                <tr>
                  <th scope="col">Control</th>
                  <th scope="col">Behavior</th>
                </tr>
              </thead>
              <tbody>
                {controlRows.map(([control, behavior]) => (
                  <tr key={control}>
                    <th scope="row">{control}</th>
                    <td>{behavior}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          className="component-doc-band accessibility-band"
          id="accessibility"
          aria-labelledby="accessibility-title"
        >
          <div>
            <p className="eyebrow">Lifecycle contract</p>
            <h2 id="accessibility-title">Accessibility</h2>
          </div>
          <dl>
            <div>
              <dt>Semantic content</dt>
              <dd>The selected host and all children render normally before enhancement.</dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>Autoplay and playback controls complete synchronously at their endpoint.</dd>
            </div>
            <div>
              <dt>Server rendering</dt>
              <dd>
                No timeline or animation scope is created until the host mounts on the client.
              </dd>
            </div>
            <div>
              <dt>Cleanup</dt>
              <dd>Unmount and configuration changes revert scoped instances and inline styles.</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
