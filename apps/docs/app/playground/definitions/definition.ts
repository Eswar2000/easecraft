import {
  choice,
  easing,
  range,
  type FieldMap,
  type Item,
  type Settings,
  type SettingsOf,
} from "../fields";
import type { Child, Element, List, Prop } from "../printer";

/** A heading in the settings, and the fields under it. */
export interface Group<Name extends string = string> {
  readonly fields: readonly Name[];
  readonly title: string;
}

/** One row of the timing sheet: a motion, or several of the same that take turns. */
export interface Track {
  readonly duration: number;
  readonly easing: string;
  readonly label: string;
  /** Plays as soon as the stage does, rather than when something else happens. */
  readonly leads?: boolean;
  /** When it starts, in milliseconds. */
  readonly start?: number;
  readonly turns?: {
    readonly count: number;
    readonly interval: number;
    /** The last one goes first. */
    readonly reversed?: boolean;
  };
}

/** The parts of the generated code that are not plain settings. */
export interface Example {
  readonly children?: readonly Child[];
  /** What the component is filled with, as constants above it. */
  readonly data?: readonly List[];
  /** Renders the element once for each entry of a list, as `list.map((entry) => …)`. */
  readonly each?: readonly [list: string, entry: string];
  /** Stands before the component, inside the provider. */
  readonly leading?: Element;
  readonly props?: readonly Prop[];
  readonly react?: readonly string[];
  /** Statements at the top of the function. */
  readonly setup?: readonly string[];
  /** Types that come from the component's module. */
  readonly types?: readonly string[];
}

/** What only the rendered stage can tell. */
export interface StageFacts {
  /** How many lines the text takes. */
  readonly lines: number;
}

/*
 * What the playground knows about a component. The names and values follow from the fields. They are
 * parameters of their own so that TypeScript can compare definitions of different components.
 */
export interface Definition<
  Fields extends FieldMap = FieldMap,
  Name extends string = keyof Fields & string,
  Values extends Settings = SettingsOf<Fields>,
> {
  readonly fields: Fields;
  /** One of them is always open. To begin with, it is the first. */
  readonly groups: readonly [Group<Name>, ...Group<Name>[]];
  example(settings: Values): Example;
  /** The fields that do nothing with these settings. They are left out everywhere. */
  idle?(settings: Values): readonly Name[];
  /** Puts right what two fields have to agree on. */
  settle?(settings: Values): Partial<Values>;
  tracks(settings: Values, facts: StageFacts): readonly Track[];
}

/** Keeps the exact types of the fields, so stages and code know their settings. */
export function define<Fields extends FieldMap>(
  definition: Definition<Fields>,
): Definition<Fields> {
  return definition;
}

/* The settings that most components share. Their limits are the same wherever they turn up. */

const plays = true;

export const delay = (hint: string) =>
  range({
    fallback: 0,
    hint,
    label: "Delay",
    max: 800,
    min: 0,
    plays,
    prop: "delay",
    standard: 0,
    step: 20,
    unit: "ms",
  });

export const distance = range({
  fallback: 12,
  hint: "How far it travels into place.",
  label: "Distance",
  max: 48,
  min: 0,
  plays,
  prop: "distance",
  step: 1,
  token: ["distance", "medium"],
  unit: "px",
});

export const duration = range({
  fallback: 300,
  label: "Duration",
  max: 1200,
  min: 100,
  plays,
  prop: "duration",
  step: 20,
  token: ["duration", "normal"],
  unit: "ms",
});

export const enterEasing = easing({
  fallback: "enter",
  label: "Easing",
  plays,
  prop: "easing",
  standard: "enter",
});

export const exitDuration = range({
  fallback: 180,
  label: "Exit duration",
  max: 1200,
  min: 100,
  prop: "exitDuration",
  step: 20,
  token: ["duration", "fast"],
  unit: "ms",
});

export const exitEasing = easing({
  fallback: "exit",
  label: "Exit easing",
  prop: "exitEasing",
  standard: "exit",
});

export const interval = range({
  fallback: 60,
  hint: "From one start to the next.",
  label: "Interval",
  max: 200,
  min: 0,
  plays,
  prop: "interval",
  step: 5,
  token: ["stagger", "normal"],
  unit: "ms",
});

export const maxDelay = range({
  fallback: 600,
  hint: "The last one never waits longer than this.",
  label: "Max delay",
  max: 1200,
  min: 0,
  plays,
  prop: "maxDelay",
  step: 20,
  token: ["duration", "slow"],
  unit: "ms",
});

export const order = choice({
  fallback: "forward",
  label: "Order",
  options: [
    ["forward", "First to last"],
    ["reverse", "Last to first"],
  ],
  plays,
  prop: "order",
  standard: "forward",
});

export const preset = choice({
  fallback: "fade-rise",
  label: "Preset",
  options: [
    ["fade", "Fade"],
    ["rise", "Rise"],
    ["fade-rise", "Fade and rise"],
  ],
  plays,
  prop: "preset",
  standard: "fade-rise",
});

export const reorderEasing = easing({
  fallback: "move",
  hint: "For those that close the gap.",
  label: "Reorder easing",
  prop: "reorderEasing",
  standard: "move",
});

/** The wait between items, shortened the way the components do it to stay within the maximum. */
export function boundInterval(count: number, wanted: number, longest: number): number {
  return Math.min(wanted, longest / Math.max(1, count - 1));
}

/** When the last one of a track has finished. */
export function getTrackEnd({ duration: length, start = 0, turns }: Track): number {
  return start + length + (turns ? Math.max(0, turns.count - 1) * turns.interval : 0);
}

/** Unique ids for the generated code. Short titles name themselves, and long ones are counted. */
export function toSlugs(entries: readonly Item[], noun: string): string[] {
  const used = new Set<string>();

  return entries.map(({ title }, index) => {
    const words = title
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\u0300-\u036f'’]/gu, "")
      .split(/[^a-z\d]+/u)
      .filter(Boolean);
    const named = words.length > 0 && words.length < 4;
    const base = named ? words.join("-") : `${noun}-${(index + 1).toString()}`;
    let slug = base;

    for (let copy = 2; used.has(slug); copy += 1) {
      slug = `${base}-${copy.toString()}`;
    }

    used.add(slug);
    return slug;
  });
}
