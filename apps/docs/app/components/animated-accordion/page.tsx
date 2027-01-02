import type { Metadata } from "next";

import { PlaygroundLink } from "../../playground/playground-link";
import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { AnimatedAccordionDemo } from "./animated-accordion-demo";

export const metadata: Metadata = {
  title: "Animated Accordion | Easecraft",
  description: "Accessible intrinsic-height accordion transitions with retained panel exits.",
};

const examples = [
  {
    id: "usage",
    title: "Package usage",
    code: `import { AnimatedAccordion } from "easecraft";

<AnimatedAccordion
  aria-label="Project details"
  items={details}
  getValue={(detail) => detail.id}
  getLabel={(detail) => detail.label}
  defaultValue="overview"
>
  {(detail) => <ProjectDetail detail={detail} />}
</AnimatedAccordion>`,
  },
  {
    id: "controlled",
    title: "Any number open, kept in your own state",
    code: `const [open, setOpen] = useState<readonly string[]>(["overview"]);

<AnimatedAccordion
  aria-label="Project details"
  mode="multiple"
  value={open}
  onValueChange={setOpen}
  items={details}
  getValue={(detail) => detail.id}
  getLabel={(detail) => detail.label}
  isDisabled={(detail) => detail.archived}
  duration="slow"
  exitDuration="normal"
>
  {(detail) => <ProjectDetail detail={detail} />}
</AnimatedAccordion>`,
  },
  {
    id: "sign",
    title: "A sign for open and closed, in your own CSS",
    code: `[data-easecraft-accordion-indicator]::before {
  content: "+";
}

[data-state="open"] > [data-easecraft-accordion-indicator]::before {
  content: "\u2212";
}`,
  },
] as const;

const apiRows = [
  ["items", "readonly Item[]", "required", "Heading and panel data"],
  ["getValue", "(item) => string", "required", "Stable, unique item value"],
  ["getLabel", "(item) => ReactNode", "required", "Heading content, inside its button"],
  ["children", "(item) => ReactNode", "required", "Panel renderer"],
  ["aria-label", "string", "none", "Name of the group"],
  ["aria-labelledby", "string", "none", "Element that names the group"],
  ["mode", '"single" | "multiple"', '"single"', "Expansion model"],
  [
    "value",
    "string | readonly string[]",
    "uncontrolled",
    "Controlled open value, or a list of them in multiple mode. In single mode, undefined keeps all closed",
  ],
  ["defaultValue", "string | readonly string[]", "none", "Initial open value or values"],
  ["onValueChange", "(value) => void", "none", "Called with the new value when a panel is toggled"],
  ["collapsible", "boolean", "true", "Allow the open panel to close. Single mode only"],
  ["disabled", "boolean", "false", "Disable the full accordion"],
  ["isDisabled", "(item) => boolean", "none", "Disable individual items"],
  ["headingLevel", "2 | 3 | 4 | 5 | 6", "3", "Level of the heading around each button"],
  ["duration", "duration token | number", '"normal"', "Opening duration"],
  ["easing", "easing token | string", '"enter"', "Opening easing"],
  ["exitDuration", "duration token | number", '"fast"', "Closing duration"],
  ["exitEasing", "easing token | string", '"exit"', "Closing easing"],
  ["as", "HTML tag", '"div"', "Polymorphic host element"],
  ["itemClassName", "string", "none", "Class for each item"],
  ["headerClassName", "string", "none", "Class for each heading"],
  ["triggerClassName", "string", "none", "Class for each button"],
  ["contentClassName", "string", "none", "Class for each panel, whose height is animated"],
  ["contentStyle", "CSSProperties", "none", "Inline style for each panel"],
  [
    "bodyClassName",
    "string",
    "none",
    "Class for the wrapper inside each panel. Put padding here, so that it is measured",
  ],
] as const;

export default function AnimatedAccordionPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Layout</p>
            <h1 className="doc-title" id="component-title">
              Animated Accordion
            </h1>
          </div>
          <div className="doc-intro">
            <p className="doc-lead">
              A stack of headings that open in place. Each panel is measured, so it opens to the
              height of its own content, and everything below moves down to make room.
            </p>
            <PlaygroundLink component="animated-accordion" />
          </div>
        </section>

        <AnimatedAccordionDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="animated-accordion" />
        </div>

        <section className="doc-section" aria-labelledby="usage-title">
          <h2 className="doc-section-title" id="usage-title">
            Use it
          </h2>
          <div className="accordion-examples">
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
                Each heading holds a button that controls one region and names it. Both keep their
                IDs while the panel is closed.
              </dd>
            </div>
            <div>
              <dt>Name and headings</dt>
              <dd>
                Name the group with aria-label or aria-labelledby. Set headingLevel to fit the
                outline of your page.
              </dd>
            </div>
            <div>
              <dt>Keyboard</dt>
              <dd>
                Arrow keys, Home, End, Enter, and Space follow the accordion APG pattern. Disabled
                items are skipped.
              </dd>
            </div>
            <div>
              <dt>Retained exit</dt>
              <dd>
                Closing content becomes inert and hidden from assistive technology before it has
                finished moving.
              </dd>
            </div>
            <div>
              <dt>Focus safety</dt>
              <dd>If focus is inside a panel when it starts to close, it moves to that button.</dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>
                Panels open and close at once, without creating an animation. State and semantics
                are the same.
              </dd>
            </div>
            <div>
              <dt>Server rendering</dt>
              <dd>
                Open content and the semantics of closed panels are already in the HTML from the
                server.
              </dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
