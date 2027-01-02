import type { Metadata } from "next";

import { SiteHeader } from "../../site-header";
import { ComponentDeliveryPanel } from "../component-delivery-panel";
import { ToastStackDemo } from "./toast-stack-demo";

export const metadata: Metadata = {
  title: "Toast Stack | Easecraft",
  description: "Accessible queued notifications with pausable timers and animated reflow.",
};

const examples = [
  {
    id: "usage",
    title: "Package usage",
    code: `import { ToastStack } from "easecraft";

<ToastStack
  items={notifications}
  limit={3}
  onDismiss={(id) => removeNotification(id)}
/>`,
  },
  {
    id: "list",
    title: "The list is yours: add to it, and take each one out when it leaves",
    code: `import { ToastStack, type ToastStackItem } from "easecraft";

const [items, setItems] = useState<readonly ToastStackItem[]>([]);

function notify(item: ToastStackItem) {
  setItems((current) => [...current, item]);
}

<ToastStack
  items={items}
  onDismiss={(id) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }}
/>`,
  },
  {
    id: "kinds",
    title: "One with an action, and an urgent one that stays",
    code: `notify({
  id: "reply-1",
  title: "Ann replied",
  description: "“Looks good to me.”",
  duration: 10000,
  action: {
    label: "Reply",
    altText: "Open the conversation with Ann",
    onClick: openConversation,
  },
});

notify({
  id: "offline",
  title: "You are offline",
  description: "Your changes are kept on this device.",
  priority: "assertive",
  duration: Infinity,
});`,
  },
  {
    id: "colors",
    title: 'Your own look, in your own CSS, with contentClassName="toast"',
    code: `/* Shared with the other components */
:root {
  --easecraft-color-surface: #faf5ff;
  --easecraft-color-text: #2e1065;
  --easecraft-color-border: #8b5cf6;
  --easecraft-radius-surface: 12px;
}

/* Only these notices */
.toast {
  --easecraft-toast-background: white;
  --easecraft-toast-foreground: black;
  --easecraft-toast-border: black;
  --easecraft-toast-padding: 1rem;
  --easecraft-toast-radius: 0;
  --easecraft-toast-shadow: none;
}`,
  },
] as const;

type Row = readonly [name: string, type: string, defaultValue: string, purpose: string];

const stackRows: readonly Row[] = [
  ["items", "readonly ToastStackItem[]", "required", "Controlled notification queue, oldest first"],
  [
    "onDismiss",
    "(id, reason) => void",
    "required",
    "Called when one leaves. The reason is action, close, escape, swipe or timeout",
  ],
  ["limit", "number", "3", "Maximum visible notifications. The rest wait"],
  ["duration", "number", "5000", "Default auto-dismiss delay in milliseconds"],
  ["onPauseChange", "(id, paused) => void", "none", "Timer pause notifications"],
  ["entryDuration", "duration token | number", '"normal"', "Entry duration"],
  ["exitDuration", "duration token | number", '"fast"', "Exit duration"],
  ["reflowDuration", "duration token | number", '"normal"', "Stack reflow duration"],
  ["distance", "distance token | number", '"medium"', "Entry and exit travel"],
  ["easing", "easing token | string", '"enter"', "Entry easing"],
  ["exitEasing", "easing token | string", '"exit"', "Exit easing"],
  ["reflowEasing", "easing token | string", '"move"', "Stack reflow easing"],
  ["swipeDirection", '"up" | "down" | "left" | "right"', '"right"', "Swipe dismissal axis"],
  ["swipeThreshold", "number", "50", "Required swipe distance in pixels"],
  ["closeLabel", "string", '"Dismiss notification"', "Text and name of each close button"],
  ["label", "string", '"Notification"', "What a screen reader says before each one"],
  [
    "viewportLabel",
    "string",
    '"Notifications ({hotkey})"',
    "Name of the region around the stack. The hotkey is filled in",
  ],
  ["hotkey", "string[]", '["F8"]', "Viewport focus shortcut"],
  [
    "announcerContainer",
    "Element | DocumentFragment",
    "document.body",
    "Live-region portal target",
  ],
  [
    "viewportStyle",
    "CSSProperties",
    "none",
    'Inline style for the stack. Set its place here: bottom: 16 and top: "auto" move it down',
  ],
  ["viewportClassName", "string", "none", "Class for the stack"],
  [
    "toastStyle",
    "CSSProperties",
    "none",
    'Inline style for each list item. Set touchAction: "pan-y" if a finger on it should still scroll the page',
  ],
  ["toastClassName", "string", "none", "Class for each list item, which follows a swipe"],
  ["contentStyle", "CSSProperties", "none", "Inline style for each notification"],
  ["contentClassName", "string", "none", "Class for each notification, which moves in and out"],
  ["actionClassName", "string", "none", "Class for each action button"],
  ["closeClassName", "string", "none", "Class for each close button"],
];

const itemRows: readonly Row[] = [
  ["id", "string | number", "required", "Stable, unique id. onDismiss gives it back"],
  ["title", "ReactNode", "required", "What happened"],
  ["description", "ReactNode", "none", "More about it"],
  [
    "duration",
    "number",
    "the stack's duration",
    "Auto-dismiss delay for this one. With Infinity it stays until it is dismissed",
  ],
  [
    "priority",
    '"polite" | "assertive"',
    '"polite"',
    "Announcement priority. Assertive ones interrupt a screen reader",
  ],
  ["action.label", "ReactNode", "required", "Button that acts on it and then dismisses it"],
  [
    "action.altText",
    "string",
    "required",
    "Another way to do the same. A screen reader announces this instead of the button",
  ],
  ["action.onClick", "() => void", "none", "Called when the button is pressed"],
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

export default function ToastStackPage() {
  return (
    <div className="site-shell doc-page">
      <SiteHeader page="component" />

      <main className="doc-main">
        <section className="doc-header" aria-labelledby="component-title">
          <div>
            <p className="doc-label">Component / Feedback</p>
            <h1 className="doc-title" id="component-title">
              Toast Stack
            </h1>
          </div>
          <p className="doc-lead">
            Tells people what happened without stopping them. Notifications wait their turn, stay
            for a while and make room for the next, and their time stops while someone is reading.
          </p>
        </section>

        <ToastStackDemo />

        <div id="delivery">
          <ComponentDeliveryPanel slug="toast-stack" />
        </div>

        <section className="doc-section" aria-labelledby="usage-title">
          <h2 className="doc-section-title" id="usage-title">
            Use it
          </h2>
          <div className="news-examples">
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
          <div className="news-reference">
            <Reference id="api-stack" name="Prop" rows={stackRows} title="ToastStack" />
            <Reference id="api-item" name="Field" rows={itemRows} title="Each item" />
          </div>
        </section>

        <section className="doc-section" id="accessibility" aria-labelledby="accessibility-title">
          <h2 className="doc-section-title" id="accessibility-title">
            Accessibility
          </h2>
          <dl className="doc-notes">
            <div>
              <dt>Announcements</dt>
              <dd>
                Radix Toast announces each one once. Polite notices use a status region; urgent
                notices use assertive priority.
              </dd>
            </div>
            <div>
              <dt>Pausable timers</dt>
              <dd>Hover, focus, and window blur pause auto-dismiss until interaction ends.</dd>
            </div>
            <div>
              <dt>Keyboard</dt>
              <dd>
                F8 focuses the viewport and every close or action control remains reachable. Tab
                starts at the newest.
              </dd>
            </div>
            <div>
              <dt>Focus</dt>
              <dd>
                A new notification never takes the focus. Dismiss the one you are in, and the focus
                stays with the stack.
              </dd>
            </div>
            <div>
              <dt>Things people must not miss</dt>
              <dd>
                Give those an infinite duration, and keep the same information somewhere on the
                page.
              </dd>
            </div>
            <div>
              <dt>Swipe</dt>
              <dd>Nobody has to swipe. The close button and Escape do the same.</dd>
            </div>
            <div>
              <dt>Reduced motion</dt>
              <dd>
                Entry, exit, and reflow settle immediately without changing announcements or how
                long they stay.
              </dd>
            </div>
            <div>
              <dt>Server rendering</dt>
              <dd>The server renders the empty region. Notifications are added in the browser.</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
