"use client";

import { getComponent, getInstallPlan } from "easecraft-registry";
import type { CSSProperties } from "react";

import { Segmented } from "./controls";
import { CopyButton } from "./copy-button";
import {
  generatePlaygroundCode,
  getPlaygroundCodeLines,
  getPlaygroundInstallCommand,
} from "./playground-code";
import { viewFields, type PlaygroundState } from "./playground-state";

/** As many characters as fit next to each other. What gets copied has lines of the usual length. */
const panelWidth = 48;

/** The code for what is on the stage, in the three ways to adopt it. */
export function CodePanel({
  onModeChange,
  state,
}: {
  readonly onModeChange: (mode: string) => void;
  readonly state: PlaygroundState;
}) {
  const { docsPath } = getComponent(state.component);
  const command = getPlaygroundInstallCommand(state);
  const lines = getPlaygroundCodeLines(state, panelWidth);
  const fileCount = getInstallPlan(state.component, "copy-source").files.length;

  return (
    <>
      <Segmented
        aria-label="How to use it"
        options={viewFields.codeMode.options}
        value={state.codeMode}
        onChange={onModeChange}
      />
      <div className="bench-command">
        <pre aria-label="Install command" role="group">
          <code>
            {command.split(" ").map((word) => (
              <span key={word}>{word} </span>
            ))}
          </code>
        </pre>
        <CopyButton getText={() => command} what="install command">
          Copy
        </CopyButton>
      </div>
      {state.codeMode === "copy-source" && (
        <p>
          The component itself is {fileCount} files that become yours.{" "}
          <a className="doc-link" href={`${docsPath}#delivery`}>
            Copy them from the docs
          </a>
        </p>
      )}
      {state.codeMode === "token-override" && (
        <p>Tokens set the pace for everything inside the provider, not just for this component.</p>
      )}
      <div className="bench-source">
        <div className="bench-command">
          <div className="bench-file">
            <code>example.tsx</code>
            {lines.some(({ changed }) => changed) && (
              <span className="bench-file-key">Your changes</span>
            )}
          </div>
          <CopyButton getText={() => generatePlaygroundCode(state)} what="code">
            Copy
          </CopyButton>
        </div>
        {/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- A scroll area must take keyboard focus. */}
        <pre aria-label="Code" role="group" tabIndex={0}>
          <code>
            {lines.map(({ changed, text }, index) => {
              const Line = changed ? "mark" : "span";

              return (
                <Line key={index} style={{ "--indent": text.search(/\S|$/u) } as CSSProperties}>
                  {text}
                  {"\n"}
                </Line>
              );
            })}
          </code>
        </pre>
        {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
      </div>
    </>
  );
}
