"use client";

import type { ComponentSlug } from "easecraft-registry";
import { useCallback, useEffect, useState } from "react";

import type { PropsFor, SettingsFor } from "../definitions";
import type { StageFacts } from "../definitions/definition";

/** One playing of a stage. */
export interface Take {
  /** Someone pressed Replay. Otherwise a setting changed. */
  readonly asked: boolean;
  readonly count: number;
}

export interface StageProps<Slug extends ComponentSlug> {
  /** Puts what happens on the stage into the settings, such as the tab that was opened. */
  readonly change: (changes: Partial<SettingsFor<Slug>>) => void;
  /** What stands in for the page. Dialogs go in here. */
  readonly frame: HTMLElement | null;
  /** The component's public props, from the settings that set one. */
  readonly motion: PropsFor<Slug>;
  readonly onFacts: (facts: StageFacts) => void;
  readonly settings: SettingsFor<Slug>;
  readonly take: Take;
}

/**
 * For components that only move when something changes. Each take goes somewhere else, and comes
 * back after a while, so both directions play and everything ends up where it was.
 */
export function useDetour(take: Take, stay: number): readonly [away: boolean, end: () => void] {
  const [home, setHome] = useState(take.count);
  const away = (take.count - home) % 2 === 1;
  const end = useCallback(() => {
    setHome(take.count);
  }, [take.count]);

  useEffect(() => {
    if (!away) {
      return undefined;
    }

    const timer = setTimeout(end, stay);
    return () => {
      clearTimeout(timer);
    };
  }, [away, end, stay]);

  return [away, end];
}
