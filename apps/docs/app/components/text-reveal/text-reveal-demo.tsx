"use client";

import { MotionProvider, TextReveal, type TextRevealSplit } from "easecraft";
import { useId, useState } from "react";

const splitOptions = ["lines", "words", "characters"] as const satisfies readonly TextRevealSplit[];

export function TextRevealDemo() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [split, setSplit] = useState<TextRevealSplit>("words");
  const splitLabelId = useId();

  return (
    <MotionProvider reducedMotion={reducedMotion ? "always" : "system"}>
      <section className="doc-preview" aria-label="Text Reveal interactive preview">
        <div className="doc-controls">
          <div className="doc-field">
            <span id={splitLabelId}>Split text by</span>
            <div className="doc-segmented" role="group" aria-labelledby={splitLabelId}>
              {splitOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={split === option}
                  onClick={() => {
                    setSplit(option);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className="doc-controls-end">
            <label className="doc-switch">
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(event) => {
                  setReducedMotion(event.currentTarget.checked);
                }}
              />
              <span aria-hidden="true" />
              Reduce motion
            </label>
            <button
              className="doc-button doc-button-primary"
              type="button"
              onClick={() => {
                setReplayKey((key) => key + 1);
              }}
            >
              Replay
            </button>
          </div>
        </div>
        <div className="doc-stage">
          <p className="doc-label">Preview / {split}</p>
          <TextReveal
            as="h2"
            className="doc-display"
            duration="slow"
            key={replayKey}
            split={split}
            stagger={split === "characters" ? "tight" : "normal"}
          >
            Motion should explain what changed.
          </TextReveal>
        </div>
      </section>
    </MotionProvider>
  );
}
