import type { Metadata } from "next";

import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { AnimatedTabsDemo } from "./animated-tabs-demo";

export const metadata: Metadata = {
  title: "Animated Tabs | Easecraft",
  description: "Accessible keyboard-ready tabs with animated indicators and panels for React.",
};

const styleCode = `/* Shared with the other components */
:root {
  --easecraft-color-accent: #8b5cf6;
}

/* Only these tabs */
.workspace-tabs {
  --easecraft-tabs-indicator: #b45309;
}`;

const usageCode = `import { AnimatedTabs } from "easecraft";

<AnimatedTabs
  items={views}
  getValue={(view) => view.id}
  getLabel={(view) => view.label}
  aria-label="Workspace views"
>
  {(view) => <ViewPanel view={view} />}
</AnimatedTabs>`;

const apiRows = [
  ["items", "readonly Item[]", "required", "Tab and panel data"],
  ["getValue", "(item) => string", "required", "Stable, unique value (empty string allowed)"],
  ["getLabel", "(item) => ReactNode", "required", "Tab label renderer"],
  ["children", "(item) => ReactNode", "required", "Selected panel renderer"],
  ["aria-label", "string", "none", "Name of the tab list"],
  ["aria-labelledby", "string", "none", "Element that names the tab list"],
  ["value", "string", "uncontrolled", "Controlled selected value"],
  ["defaultValue", "string", "first enabled", "Initial uncontrolled value"],
  ["onValueChange", "(value) => void", "none", "Selection callback"],
  ["activationMode", '"automatic" | "manual"', '"automatic"', "Keyboard activation"],
  ["orientation", '"horizontal" | "vertical"', '"horizontal"', "ARIA and arrow direction"],
  ["loop", "boolean", "true", "Wrap arrow navigation"],
  ["isDisabled", "(item) => boolean", "none", "Disable individual tabs"],
  ["duration", "duration token | number", '"normal"', "Indicator and panel duration"],
  ["distance", "distance token | number", '"small"', "Panel travel distance"],
  ["easing", "easing token | string", '"move"', "Indicator easing"],
  ["panelEasing", "easing token | string", '"enter"', "Panel easing"],
  ["as", "HTML tag", '"div"', "Polymorphic host element"],
] as const;

export default function AnimatedTabsPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Layout</p>
            <h1 className="doc-title" id="component-title">
              Animated Tabs
            </h1>
          </div>
          <p className="doc-lead">
            Navigate linked views with complete tab semantics, roving focus, automatic or manual
            activation, and a measured indicator that follows selection without obscuring focus.
          </p>
        </section>

        <AnimatedTabsDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="animated-tabs" />
        </div>

        <section className="doc-section" aria-labelledby="usage-title">
          <h2 className="doc-section-title" id="usage-title">
            Use it
          </h2>
          <div className="tabs-examples">
            <figure className="doc-code">
              <figcaption className="doc-label" id="usage-caption">
                Package usage
              </figcaption>
              <pre aria-labelledby="usage-caption" role="group">
                <code>{usageCode}</code>
              </pre>
            </figure>
            <figure className="doc-code">
              <figcaption className="doc-label" id="style-caption">
                The marker’s color, in your own CSS
              </figcaption>
              <pre aria-labelledby="style-caption" role="group">
                <code>{styleCode}</code>
              </pre>
            </figure>
          </div>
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
              <dt>Semantic linkage</dt>
              <dd>
                Each tab, including a disabled tab, controls and labels its own panel. Inactive
                panels stay hidden. Only the selected panel renders its content and accepts focus.
              </dd>
            </div>
            <div>
              <dt>Name</dt>
              <dd>Name the tab list with aria-label, or point aria-labelledby at a heading.</dd>
            </div>
            <div>
              <dt>Keyboard</dt>
              <dd>
                Arrow keys, Home, and End move focus while disabled tabs are skipped. The Tab key
                always starts at the selected tab.
              </dd>
            </div>
            <div>
              <dt>Activation</dt>
              <dd>Automatic mode selects on focus; manual mode waits for Enter or Space.</dd>
            </div>
            <div>
              <dt>Focus</dt>
              <dd>
                If focus is inside the open panel when the selection changes, it moves to the new
                panel.
              </dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>Selection, content, and indicator position update immediately.</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
