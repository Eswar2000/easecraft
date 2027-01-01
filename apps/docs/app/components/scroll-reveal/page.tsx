import type { Metadata } from "next";

import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { ScrollRevealDemo } from "./scroll-reveal-demo";

export const metadata: Metadata = {
  title: "Scroll Reveal | Easecraft",
  description: "Accessible viewport reveals with visible SSR and no-JavaScript fallbacks.",
};

const examples = [
  {
    id: "usage",
    title: "Package usage",
    code: `import { ScrollReveal } from "easecraft";

<ScrollReveal
  preset="fade-rise"
  threshold={0.5}
  rootMargin="0px 0px -25% 0px"
>
  <ProjectCard />
</ScrollReveal>`,
  },
  {
    id: "turns",
    title: "Side by side, one after the other",
    code: `<ul className="team">
  {people.map((person, index) => (
    <ScrollReveal as="li" key={person.id} delay={index * 100}>
      <Profile person={person} />
    </ScrollReveal>
  ))}
</ul>`,
  },
  {
    id: "panel",
    title: "Inside a scrolling panel, measured from the edges of the panel",
    code: `const [panel, setPanel] = useState<HTMLDivElement | null>(null);

<div
  aria-label="Release notes"
  className="panel"
  ref={setPanel}
  role="region"
  tabIndex={0}
>
  {releases.map((release) => (
    <ScrollReveal as="article" key={release.id} observerRoot={panel}>
      <ReleaseNote release={release} />
    </ScrollReveal>
  ))}
</div>`,
  },
  {
    id: "styles",
    title: "Your own CSS, for the Tab key and for print",
    code: `/* More than your margin, so that Tab brings what waits far enough up to come in. */
html {
  scroll-padding-bottom: 40vh;
}

/* Nobody can scroll on paper, so print everything. */
@media print {
  [data-easecraft-scroll-reveal] {
    opacity: 1 !important;
    visibility: visible !important;
  }
}`,
  },
] as const;

const apiRows = [
  ["children", "ReactNode", "none", "What comes in. It is part of the page from the start"],
  ["as", "HTML tag", '"div"', "Polymorphic semantic host"],
  [
    "threshold",
    "number | readonly number[]",
    "0.15",
    "How much of it has to be in view, from 0 to 1. Of several numbers the lowest counts, and an empty list counts as 0",
  ],
  [
    "rootMargin",
    "string",
    '"0px 0px -10% 0px"',
    "Moves the edges of the view, in px or %. Negative values move them inwards, so that it starts later",
  ],
  [
    "observerRoot",
    "Element | Document | null",
    "null",
    "The scrolling element whose edges count. Without one, it is the window",
  ],
  [
    "once",
    "boolean",
    "true",
    "Comes in once and then stops observing. When false, it waits again after it was completely out of view",
  ],
  [
    "preset",
    '"fade" | "rise" | "fade-rise"',
    '"fade-rise"',
    "Reveal treatment. While it waits, rise also hides it from the keyboard and screen readers",
  ],
  ["duration", "duration token | number", '"normal"', "Reveal duration"],
  [
    "distance",
    "distance token | number",
    '"medium"',
    "How far it rises. A negative number lets it come from above. When once is false, never further than what shows of it",
  ],
  ["delay", "number", "0", "Wait before it starts, in milliseconds"],
  ["easing", "easing token | string", '"enter"', "Reveal easing"],
  ["onReveal", "() => void", "none", "Called when it has come in"],
  [
    "onVisibilityChange",
    "(visible) => void",
    "none",
    "Called with true when it has come in and, when once is false, with false when it has left",
  ],
] as const;

export default function ScrollRevealPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Layout</p>
            <h1 className="doc-title" id="component-title">
              Scroll Reveal
            </h1>
          </div>
          <p className="doc-lead">
            Keeps something back until the reader gets to it. Its place is there from the start, so
            nothing around it moves. Without JavaScript it simply shows.
          </p>
        </section>

        <ScrollRevealDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="scroll-reveal" />
        </div>

        <section className="doc-section" aria-labelledby="usage-title">
          <h2 className="doc-section-title" id="usage-title">
            Use it
          </h2>
          <div className="entrance-examples">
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
          <div
            aria-labelledby="api-title"
            className="doc-table-wrap entrance-reference"
            role="group"
          >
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
              <dd>
                With fade and fade-rise, something that waits is only transparent, so screen readers
                reach it at any time. With rise they do not. Use that one for decoration.
              </dd>
            </div>
            <div>
              <dt>Keyboard</dt>
              <dd>
                Tab into something that waits scrolls to it, and it comes in. If it is in the window
                already, but still below your margin, nothing scrolls and the focus stays invisible.
                Scroll padding that is larger than your margin prevents that.
                <code>html {"{ scroll-padding-bottom: 40vh }"}</code>
              </dd>
            </div>
            <div>
              <dt>No layout shift</dt>
              <dd>
                It takes up its place from the start. Only opacity, visibility, and transforms
                change.
              </dd>
            </div>
            <div>
              <dt>The first screen</dt>
              <dd>
                Do not wrap what people see first. It would disappear for a moment after the page
                has loaded.
              </dd>
            </div>
            <div>
              <dt>Tall content</dt>
              <dd>
                The threshold counts from the whole element. If it is taller than the view, it never
                reaches a high one and would never come in.
              </dd>
            </div>
            <div>
              <dt>Print</dt>
              <dd>
                What nobody has scrolled to is missing on paper, unless your CSS shows it as in the
                example above.
              </dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>Content remains immediately visible and no observer or animation is created.</dd>
            </div>
            <div>
              <dt>Without JavaScript</dt>
              <dd>
                The server sends everything visible. It waits only in a browser that can bring it
                back.
              </dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
