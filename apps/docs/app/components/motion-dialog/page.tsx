import type { Metadata } from "next";

import { PlaygroundLink } from "../../playground/playground-link";
import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { MotionDialogDemo } from "./motion-dialog-demo";

export const metadata: Metadata = {
  title: "Motion Dialog | Easecraft",
  description: "Accessible modal presence with focus-safe animated entry and exit for React.",
};

const examples = [
  {
    id: "usage",
    title: "Package usage",
    code: `import { MotionDialog } from "easecraft";

<MotionDialog
  title="Publish release?"
  description="Review the release checks first."
  trigger={<button type="button">Review release</button>}
>
  <ReleaseChecklist />
</MotionDialog>`,
  },
  {
    id: "controlled",
    title: "Closed by your own buttons, with focus on the safe one",
    code: `const [open, setOpen] = useState(false);
const keepButton = useRef<HTMLButtonElement>(null);

<MotionDialog
  open={open}
  onOpenChange={setOpen}
  dismissible={false}
  initialFocusRef={keepButton}
  closeLabel="Decide later"
  title="Delete this project?"
  description="This cannot be undone."
  trigger={<button type="button">Delete project</button>}
>
  <button ref={keepButton} type="button" onClick={() => setOpen(false)}>
    Keep it
  </button>
  <button
    type="button"
    onClick={() => {
      deleteProject();
      setOpen(false);
    }}
  >
    Delete it
  </button>
</MotionDialog>`,
  },
  {
    id: "place",
    title: "Your own size and place, here at the bottom of the screen",
    code: `<MotionDialog
  contentClassName="sheet"
  contentStyle={{ maxWidth: "40rem" }}
  overlayClassName="sheet-backdrop"
  positionerStyle={{ placeItems: "end center" }}
  distance={48}
  title="Filters"
  trigger={<button type="button">Filters</button>}
>
  <FilterForm />
</MotionDialog>`,
  },
  {
    id: "colors",
    title: "Your own colors, in your own CSS",
    code: `.sheet {
  --easecraft-dialog-background: white;
  --easecraft-dialog-foreground: black;
  --easecraft-dialog-padding: 2rem;
  --easecraft-dialog-radius: 0;
}

.sheet-backdrop {
  --easecraft-dialog-overlay: rgb(0 0 0 / 80%);
}`,
  },
] as const;

const apiRows = [
  [
    "trigger",
    "ReactElement",
    "required",
    "The control that opens it and gets focus back. It has to accept a ref and button props",
  ],
  ["title", "ReactNode", "required", "Accessible dialog name, shown as a heading"],
  ["description", "ReactNode", "none", "Accessible dialog description"],
  ["children", "ReactNode", "required", "Modal body content"],
  ["open", "boolean", "uncontrolled", "Controlled requested state"],
  ["defaultOpen", "boolean", "false", "Initial uncontrolled state"],
  ["onOpenChange", "(open) => void", "none", "Requested state callback"],
  ["onAfterOpen", "() => void", "none", "Entry completion callback"],
  ["onAfterClose", "() => void", "none", "Exit completion callback"],
  ["dismissible", "boolean", "true", "Escape and backdrop dismissal"],
  ["closeLabel", "string", '"Close"', "Text and name of the close button, which is always there"],
  [
    "initialFocusRef",
    "RefObject<HTMLElement | null>",
    "first focusable",
    "Preferred initial focus",
  ],
  ["duration", "duration token | number", '"normal"', "Entry duration"],
  ["exitDuration", "duration token | number", '"fast"', "Exit duration"],
  [
    "distance",
    "distance token | number",
    '"medium"',
    "How far it rises into place, and again on the way out",
  ],
  ["easing", "easing token | string", '"enter"', "Entry easing"],
  ["exitEasing", "easing token | string", '"exit"', "Exit easing"],
  ["contentClassName", "string", "none", "Class for the dialog"],
  [
    "contentStyle",
    "CSSProperties",
    "none",
    "Inline style for the dialog. Set its size here, because a class cannot override the default",
  ],
  ["closeClassName", "string", "none", "Class for the close button"],
  ["overlayClassName", "string", "none", "Class for the backdrop"],
  ["overlayStyle", "CSSProperties", "none", "Inline style for the backdrop"],
  [
    "positionerClassName",
    "string",
    "none",
    "Class for the full-screen grid that holds the dialog and does not move",
  ],
  ["positionerStyle", "CSSProperties", "none", "Inline style for that grid. Set the place here"],
  ["portalClassName", "string", "none", "Class for the element around all three"],
  ["portalContainer", "HTMLElement | null", "document.body", "Where that element is added"],
] as const;

export default function MotionDialogPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Overlay</p>
            <h1 className="doc-title" id="component-title">
              Motion Dialog
            </h1>
          </div>
          <div className="doc-intro">
            <p className="doc-lead">
              Stops the page until something is settled. Focus goes into the dialog, stays there and
              comes back, and all of that holds until the dialog has really left.
            </p>
            <PlaygroundLink component="motion-dialog" />
          </div>
        </section>

        <MotionDialogDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="motion-dialog" />
        </div>

        <section className="doc-section" aria-labelledby="usage-title">
          <h2 className="doc-section-title" id="usage-title">
            Use it
          </h2>
          <div className="dialog-examples">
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
              <dt>Name and role</dt>
              <dd>
                Radix Dialog provides the semantics. The title names the dialog, and the description
                is read after it.
              </dd>
            </div>
            <div>
              <dt>Modal focus</dt>
              <dd>Focus moves inside, remains trapped, and returns to the trigger after exit.</dd>
            </div>
            <div>
              <dt>Dismissal</dt>
              <dd>
                Escape and backdrop presses request close when dismissal is enabled. The close
                button works either way.
              </dd>
            </div>
            <div>
              <dt>Background</dt>
              <dd>
                Until the dialog has left, the page behind it cannot be scrolled, pressed, or read
                by a screen reader.
              </dd>
            </div>
            <div>
              <dt>Exit retention</dt>
              <dd>
                The dialog stays mounted and keeps the focus while it leaves. Its buttons still work
                then, so make sure that pressing one twice does no harm.
              </dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>
                Open and close state settle immediately while all modal semantics remain. Every
                callback still runs.
              </dd>
            </div>
            <div>
              <dt>Server rendering</dt>
              <dd>The server renders the trigger. The dialog is added in the browser.</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
