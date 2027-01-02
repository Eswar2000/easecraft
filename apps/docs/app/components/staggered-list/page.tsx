import type { Metadata } from "next";

import { PlaygroundLink } from "../../playground/playground-link";
import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { StaggeredListDemo } from "./staggered-list-demo";

export const metadata: Metadata = {
  title: "Staggered List | Easecraft",
  description: "Accessible animated insertion, removal, and reordering for React lists.",
};

const usageCode = `import { StaggeredList } from "easecraft";

// Keep each project the same object between renders. A new object
// restarts any motion in progress.
const getKey = (project: Project) => project.id;

<StaggeredList
  items={projects}
  getKey={getKey}
  preset="fade-rise"
>
  {(project) => <ProjectCard project={project} />}
</StaggeredList>`;

const apiRows = [
  ["items", "readonly Item[]", "required", "Controlled list data"],
  ["getKey", "(item) => React.Key", "required", "Stable item identity"],
  ["children", "(item, state) => ReactNode", "required", "List-item content renderer"],
  ["as", '"ul" | "ol"', '"ul"', "Semantic list host"],
  ["preset", '"fade" | "rise" | "fade-rise"', '"fade-rise"', "Entry and exit treatment"],
  ["interval", "stagger token | number", '"normal"', "Delay between item starts"],
  ["maxDelay", "duration token | number", '"slow"', "Maximum stagger span"],
  ["delay", "number", "0", "Wait before entries start, in ms"],
  ["duration", "duration token | number", '"normal"', "Entry and reorder duration"],
  ["exitDuration", "duration token | number", '"fast"', "Removal duration"],
  ["order", '"forward" | "reverse"', '"forward"', "Stagger origin"],
  ["distance", "distance token | number", '"medium"', "Entry and exit travel"],
  ["easing", "easing token | string", '"enter"', "Entry easing"],
  ["exitEasing", "easing token | string", '"exit"', "Exit easing"],
  ["reorderEasing", "easing token | string", '"move"', "FLIP reorder easing"],
] as const;

export default function StaggeredListPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Layout</p>
            <h1 className="doc-title" id="component-title">
              Staggered List
            </h1>
          </div>
          <div className="doc-intro">
            <p className="doc-lead">
              Insert, remove, and reorder keyed data while preserving semantic list markup, DOM
              identity, and keyboard focus. Long sequences stay bounded by a maximum stagger span.
            </p>
            <PlaygroundLink component="staggered-list" />
          </div>
        </section>

        <StaggeredListDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="staggered-list" />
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
              <dt>List semantics</dt>
              <dd>The host remains a real unordered or ordered list with one list item per key.</dd>
            </div>
            <div>
              <dt>Focus stability</dt>
              <dd>
                Removing a focused item moves focus to its nearest remaining neighbor, or to the
                list itself if none is left.
              </dd>
            </div>
            <div>
              <dt>Exit retention</dt>
              <dd>
                Items remain visually present for exit motion but leave the accessibility tree.
              </dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>Data changes apply immediately without entry, exit, or reorder animation.</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
