"use client";

import { MotionProvider, useReducedMotion } from "easecraft";
import { defaultMotionTokens, type MotionTokenOverrides } from "easecraft-tokens";
import { useId } from "react";

import { Switch } from "../design-system/switch";
import type { CatalogEntry } from "./catalog";
import { specimens } from "./specimens";

const slowdown = 4;
const slow = <Name extends string>(tokens: Readonly<Record<Name, number>>) =>
  Object.fromEntries(
    Object.entries<number>(tokens).map(([name, value]) => [name, value * slowdown]),
  ) as Record<Name, number>;

/** Slow motion is a set of tokens, the same way an app would set its own pace. */
const slowTokens: MotionTokenOverrides = {
  duration: slow(defaultMotionTokens.duration),
  stagger: slow(defaultMotionTokens.stagger),
};

export interface Pace {
  readonly reducedMotion: boolean;
  readonly slowMotion: boolean;
}

interface PaceSwitchesProps {
  readonly onPaceChange: (pace: Pace) => void;
  readonly pace: Pace;
}

function PaceSwitches({ onPaceChange, pace }: PaceSwitchesProps) {
  // Also true when the system asks for it.
  const still = useReducedMotion();

  return (
    <>
      <Switch
        checked={pace.slowMotion}
        disabled={still}
        label="Slow motion"
        onChange={(slowMotion) => {
          onPaceChange({ ...pace, slowMotion });
        }}
      />
      <Switch
        checked={pace.reducedMotion}
        label="Reduce motion"
        onChange={(reducedMotion) => {
          onPaceChange({ ...pace, reducedMotion });
        }}
      />
    </>
  );
}

export function Stage({
  component,
  onPaceChange,
  pace,
}: PaceSwitchesProps & { readonly component: CatalogEntry }) {
  const titleId = useId();
  const Specimen = specimens[component.slug];

  return (
    <article aria-labelledby={titleId} className="stage">
      <header className="stage-header">
        <h3 className="doc-section-title" id={titleId}>
          {component.name}
        </h3>
        <p>{component.use}</p>
        <a className="doc-link" href={component.docsPath}>
          Read the docs
        </a>
      </header>
      <MotionProvider
        reducedMotion={pace.reducedMotion ? "always" : "system"}
        tokens={pace.slowMotion ? slowTokens : defaultMotionTokens}
      >
        <Specimen />
        <div className="stage-pace">
          <PaceSwitches pace={pace} onPaceChange={onPaceChange} />
        </div>
      </MotionProvider>
    </article>
  );
}
