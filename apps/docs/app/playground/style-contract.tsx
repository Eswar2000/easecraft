"use client";

import { AnimatedTabs, MotionDialog, ToastStack, type ToastStackItem } from "easecraft";
import { useState, type CSSProperties } from "react";

/** What a consumer might write. Applied as it is shown, so the code cannot drift from the result. */
const overrides = {
  "color-scheme": "light",
  "--easecraft-color-surface": "#faf5ff",
  "--easecraft-color-text": "#2e1065",
  "--easecraft-color-border": "#8b5cf6",
  "--easecraft-color-accent": "#8b5cf6",
  "--easecraft-radius-surface": "12px",
} as const;

const { "color-scheme": colorScheme, ...variables } = overrides;
const overrideStyle = { colorScheme, ...variables } as CSSProperties;

const overrideCode = `.your-app {
${Object.entries(overrides)
  .map(([name, value]) => `  ${name}: ${value};`)
  .join("\n")}
}`;

const views = [
  { id: "plan", label: "Plan", text: "The accent colors the line under the open tab." },
  { id: "build", label: "Build", text: "The labels and panels are styled by your own classes." },
  { id: "ship", label: "Ship", text: "Timing comes from motion tokens, not from these variables." },
] as const;

const notice: ToastStackItem = {
  id: "saved",
  title: "Changes saved",
  description: "Surface, text, border and radius.",
  duration: Infinity,
};

/**
 * Shows the packages' CSS variables. It is apart from both the site's theme and the workbench's
 * saved settings: nothing here is stored or put in a share link.
 */
export function StyleContract() {
  const [applied, setApplied] = useState(true);
  const [scope, setScope] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<readonly ToastStackItem[]>([notice]);

  return (
    <section aria-labelledby="style-contract-title" className="style-contract">
      <div className="style-contract-copy">
        <h2 className="doc-section-title" id="style-contract-title">
          Style with CSS variables
        </h2>
        <p>
          The components read a few shared variables. Set them on any element and everything inside
          follows. Without them, surfaces follow the page’s <code>color-scheme</code>.
        </p>
        <p>
          <a
            className="doc-link"
            href="https://github.com/Eswar2000/easecraft/blob/main/packages/react/README.md#styling"
          >
            All variables and defaults
          </a>
        </p>
        <label className="doc-switch">
          <input
            checked={applied}
            onChange={({ target }) => {
              setApplied(target.checked);
            }}
            type="checkbox"
          />
          <span aria-hidden="true" />
          Apply this CSS
        </label>
        <figure className="doc-code">
          <figcaption className="doc-label" id="style-contract-code">
            Your stylesheet
          </figcaption>
          <pre aria-labelledby="style-contract-code" role="group">
            <code>{overrideCode}</code>
          </pre>
        </figure>
      </div>

      <div
        aria-label="Styled components"
        className="style-contract-scope"
        ref={setScope}
        role="group"
        style={applied ? overrideStyle : undefined}
      >
        <AnimatedTabs
          aria-label="Project stages"
          className="style-contract-tabs"
          getLabel={({ label }) => label}
          getValue={({ id }) => id}
          items={views}
        >
          {({ text }) => <p>{text}</p>}
        </AnimatedTabs>

        <div className="style-contract-actions">
          {/* Portaled into the scope, because variables reach only what is inside it. */}
          <MotionDialog
            description="Surface, text and radius."
            portalContainer={scope}
            title="A dialog in your colors"
            trigger={
              <button className="doc-button" type="button">
                Open dialog
              </button>
            }
          >
            <p>It reads the same variables as the notice and the tabs.</p>
          </MotionDialog>
          <button
            className="doc-button"
            onClick={() => {
              setItems([notice]);
            }}
            type="button"
          >
            Show notice
          </button>
        </div>

        <div className="style-contract-notices">
          <ToastStack
            hotkey={[]}
            items={items}
            label="Style example"
            onDismiss={(id) => {
              setItems((current) => current.filter((item) => item.id !== id));
            }}
            viewportLabel="Style example notices"
            viewportStyle={{ position: "static", width: "100%", maxWidth: "24rem", padding: 0 }}
          />
        </div>
      </div>
    </section>
  );
}
