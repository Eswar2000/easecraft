"use client";

import { ScrollReveal, useReducedMotion } from "easecraft";
import { useEffect, useState } from "react";

import { getRootMargin } from "../definitions/scroll-reveal";
import type { StageProps } from "./stage";

export function ScrollRevealStage({ motion, settings, take }: StageProps<"scroll-reveal">) {
  const reducedMotion = useReducedMotion();
  const [pane, setPane] = useState<HTMLDivElement | null>(null);
  const line = 100 + settings.revealMargin;

  // Replay starts from the top, and scrolls to the first line as a reader would.
  useEffect(() => {
    if (take.asked && pane) {
      const first = pane.querySelector<HTMLElement>("p + p");

      pane.scrollTo({ behavior: "instant", top: 0 });
      pane.scrollTo({
        behavior: reducedMotion ? "instant" : "smooth",
        top: first ? first.offsetTop + (first.offsetHeight - pane.clientHeight) / 2 : 0,
      });
    }
  }, [pane, reducedMotion, take]);

  return (
    <div className="bench-scroll">
      {/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- A scroll area must take keyboard focus. */}
      <div
        aria-label="Scroll area"
        className="bench-scroll-pane"
        ref={setPane}
        role="region"
        tabIndex={0}
      >
        <p className="bench-line">Scroll down.</p>
        {settings.items.map(({ id, title }) =>
          pane ? (
            <ScrollReveal
              {...motion}
              as="p"
              className="bench-line"
              key={`${take.count.toString()}-${id.toString()}`}
              observerRoot={pane}
              rootMargin={getRootMargin(settings.revealMargin)}
            >
              {title}
            </ScrollReveal>
          ) : (
            <p className="bench-line" key={id}>
              {title}
            </p>
          ),
        )}
      </div>
      {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
      <span
        aria-hidden="true"
        className="bench-scroll-mark"
        style={{ top: `${Math.min(line, 100).toString()}%` }}
      >
        {line > 100 ? "Reveals start before this edge" : "Reveals start above this line"}
      </span>
    </div>
  );
}
