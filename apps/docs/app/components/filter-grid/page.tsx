import type { Metadata } from "next";

import { PlaygroundLink } from "../../playground/playground-link";
import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { FilterGridDemo } from "./filter-grid-demo";

export const metadata: Metadata = {
  title: "Filter Grid | Easecraft",
  description: "Accessible controlled filtering with retained exits and animated grid reflow.",
};

const examples = [
  {
    id: "usage",
    title: "Package usage",
    code: `import { FilterGrid } from "easecraft";

<FilterGrid
  items={projects}
  filters={projectFilters}
  getKey={(project) => project.id}
>
  {(project) => <ProjectCard project={project} />}
</FilterGrid>`,
  },
  {
    id: "filters",
    title: "A filter is a value, a label and a test",
    code: `import { type FilterGridFilter } from "easecraft";

type ProjectFilter = "all" | "open" | "done";

const projectFilters: readonly FilterGridFilter<Project, ProjectFilter>[] = [
  { value: "all", label: "All", matches: () => true },
  { value: "open", label: "Open", matches: (project) => !project.done },
  { value: "done", label: "Done", matches: (project) => project.done },
];`,
  },
  {
    id: "controlled",
    title: "The filter and the order in your own state, and your own words",
    code: `const [filter, setFilter] = useState<ProjectFilter>("open");
const [sorted, setSorted] = useState(false);

const byName = [...projects].sort((a, b) => a.name.localeCompare(b.name));

<FilterGrid
  items={sorted ? byName : projects}
  filters={projectFilters}
  getKey={(project) => project.id}
  value={filter}
  onValueChange={setFilter}
  controlsLabel="Filter projects"
  resultLabel={(count) => (count === 1 ? "1 project" : \`\${count} projects\`)}
  empty="Nothing here yet."
>
  {(project) => <ProjectCard project={project} />}
</FilterGrid>`,
  },
  {
    id: "styles",
    title: "Your own CSS: columns, room so that nothing below moves, and the pressed filter",
    code: `/* className="gallery" */
.gallery {
  display: grid;
  gap: 1rem;
}

/* gridClassName="gallery-items" and emptyClassName="gallery-empty" share one place. */
.gallery-items,
.gallery-empty {
  grid-area: 3 / 1;
}

.gallery-items {
  min-height: 40rem;
  grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
  gap: 1rem;
  align-content: start;
}

/* controlClassName="gallery-filter" */
.gallery-filter[aria-pressed="true"] {
  color: white;
  background: black;
  text-decoration: underline;
}`,
  },
] as const;

type Row = readonly [name: string, type: string, defaultValue: string, purpose: string];

const gridRows: readonly Row[] = [
  [
    "items",
    "readonly Item[]",
    "required",
    "All items, in the order to show them. Keep each one the same object between renders, because a new one restarts any motion in progress",
  ],
  [
    "filters",
    "readonly FilterGridFilter[]",
    "required",
    "The filters, in the order of their buttons",
  ],
  ["getKey", "(item) => React.Key", "required", "Stable, unique item identity"],
  [
    "children",
    "(item, state) => ReactNode",
    "required",
    "Item content. The state is entering, present or exiting",
  ],
  [
    "value",
    "string",
    "uncontrolled",
    "Controlled active filter. An unknown or disabled one counts as the first enabled one",
  ],
  ["defaultValue", "string", "first enabled", "Initial uncontrolled filter"],
  ["onValueChange", "(value) => void", "none", "Called when another filter is pressed"],
  ["controlsLabel", "string", '"Filter items"', "Name of the group of filters"],
  [
    "resultLabel",
    "(count, filter) => ReactNode",
    '"{count} results"',
    "Text for the count. It is announced and also names the list",
  ],
  [
    "empty",
    "ReactNode",
    '"No items match this filter."',
    "Shown after the list as soon as nothing matches, while the last items leave",
  ],
  ["duration", "duration token | number", '"normal"', "Entry and reflow duration"],
  ["exitDuration", "duration token | number", '"fast"', "Filtered-item exit duration"],
  ["interval", "stagger token | number", '"normal"', "Delay between items that enter or leave"],
  ["maxDelay", "duration token | number", '"slow"', "Maximum stagger span"],
  ["order", '"forward" | "reverse"', '"forward"', "Whether the first or the last item starts"],
  ["preset", '"fade" | "rise" | "fade-rise"', '"fade-rise"', "Entry and exit treatment"],
  ["distance", "distance token | number", '"medium"', "Entry and exit travel"],
  ["easing", "easing token | string", '"enter"', "Entry easing"],
  ["exitEasing", "easing token | string", '"exit"', "Exit easing"],
  ["reorderEasing", "easing token | string", '"move"', "Reflow easing"],
  ["as", "HTML tag", '"div"', "Polymorphic host element"],
  ["gridClassName", "string", "none", "Class for the list. Set its columns and gaps here"],
  ["gridStyle", "CSSProperties", "none", "Inline style for the list"],
  ["controlsClassName", "string", "none", "Class for the group of filters"],
  ["controlClassName", "string", "none", "Class for each filter button"],
  ["resultClassName", "string", "none", "Class for the count"],
  ["emptyClassName", "string", "none", "Class for the empty message"],
];

const filterRows: readonly Row[] = [
  ["value", "string", "required", "Unique name of the filter, which onValueChange gives back"],
  ["label", "ReactNode", "required", "What the button says"],
  ["matches", "(item) => boolean", "required", "Whether an item stays"],
  ["disabled", "boolean", "false", "Shows the button, but nobody can press it"],
];

function Reference({
  id,
  name,
  rows,
  title,
}: {
  readonly id: string;
  readonly name: string;
  readonly rows: readonly Row[];
  readonly title: string;
}) {
  return (
    <div>
      <h3 id={id}>{title}</h3>
      <div aria-labelledby={id} className="doc-table-wrap" role="group">
        <table className="doc-table">
          <thead>
            <tr>
              <th scope="col">{name}</th>
              <th scope="col">Type</th>
              <th scope="col">Default</th>
              <th scope="col">Purpose</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([field, type, defaultValue, purpose]) => (
              <tr key={field}>
                <th scope="row">
                  <code>{field}</code>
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
    </div>
  );
}

export default function FilterGridPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Layout</p>
            <h1 className="doc-title" id="component-title">
              Filter Grid
            </h1>
          </div>
          <div className="doc-intro">
            <p className="doc-lead">
              Narrows a collection down without a jump. What no longer matches leaves, what stays
              closes up in the same order, and what comes back finds its old place.
            </p>
            <PlaygroundLink component="filter-grid" />
          </div>
        </section>

        <FilterGridDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="filter-grid" />
        </div>

        <section className="doc-section" aria-labelledby="usage-title">
          <h2 className="doc-section-title" id="usage-title">
            Use it
          </h2>
          <div className="alphabet-examples">
            {examples.map(({ code, id, title }) => (
              <figure className="doc-code" key={id}>
                <figcaption className="doc-label" id={`${id}-caption`}>
                  {title}
                </figcaption>
                <pre aria-labelledby={`${id}-caption`} role="group">
                  <code>{code}</code>
                </pre>
              </figure>
            ))}
          </div>
        </section>

        <section className="doc-section" id="api" aria-labelledby="api-title">
          <h2 className="doc-section-title" id="api-title">
            API
          </h2>
          <div className="alphabet-reference">
            <Reference id="api-grid" name="Prop" rows={gridRows} title="FilterGrid" />
            <Reference id="api-filter" name="Field" rows={filterRows} title="Each filter" />
          </div>
        </section>

        <section className="doc-section" id="accessibility" aria-labelledby="accessibility-title">
          <h2 className="doc-section-title" id="accessibility-title">
            Accessibility
          </h2>
          <dl className="doc-notes">
            <div>
              <dt>Keyboard controls</dt>
              <dd>
                Every filter is a native button that says whether it is pressed. Tab moves between
                them, and Enter or Space presses one.
              </dd>
            </div>
            <div>
              <dt>The pressed filter</dt>
              <dd>
                Its look is your own CSS. Use more than a color for it, such as an underline.
                <code>{'[aria-pressed="true"]'}</code>
              </dd>
            </div>
            <div>
              <dt>Result announcements</dt>
              <dd>
                The new count is announced once, as soon as a filter is pressed, and not for every
                step of the motion.
              </dd>
            </div>
            <div>
              <dt>No results</dt>
              <dd>
                Only the count is announced, not the empty message. Say it there too, as in “No
                letters”.
              </dd>
            </div>
            <div>
              <dt>Focus stability</dt>
              <dd>
                Filtering a focused item away moves focus to its nearest remaining neighbor, or to
                the list itself if none is left. Items that are leaving are out of reach of the
                keyboard and screen readers.
              </dd>
            </div>
            <div>
              <dt>Reading order</dt>
              <dd>
                The list is always in the order you see. Motion never changes it, and it stays a
                real list with the right number of items.
              </dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>Filtering and layout changes settle immediately while semantics stay intact.</dd>
            </div>
            <div>
              <dt>Server rendering</dt>
              <dd>
                The server renders the filters, the count and the items that match the active
                filter.
              </dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
