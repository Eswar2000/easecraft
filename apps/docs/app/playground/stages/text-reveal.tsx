"use client";

import { TextReveal } from "easecraft";
import { useEffect, useRef } from "react";

import type { StageProps } from "./stage";

export function TextRevealStage({ motion, onFacts, settings, take }: StageProps<"text-reveal">) {
  const element = useRef<HTMLParagraphElement>(null);

  // Only the rendered text can tell how many lines it takes.
  useEffect(() => {
    const text = element.current;

    if (!text || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      const leading = Number.parseFloat(getComputedStyle(text).lineHeight);
      onFacts({ lines: Math.max(1, Math.round(text.clientHeight / leading)) });
    });
    observer.observe(text);
    return () => {
      observer.disconnect();
    };
  }, [onFacts, take.count]);

  return (
    <div className="bench-sentence" data-long={settings.text.length > 60 || undefined}>
      <TextReveal {...motion} as="p" className="doc-display" key={take.count} ref={element}>
        {settings.text}
      </TextReveal>
    </div>
  );
}
