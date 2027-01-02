"use client";

import { AnimatedAccordion } from "easecraft";

import type { SettingsFor } from "../definitions";
import type { Item } from "../fields";
import { useDetour, type StageProps } from "./stage";

const getTitle = ({ title }: Item) => title;
const getValue = ({ id }: Item) => id.toString();
const getBody = ({ text }: Item) => <p>{text}</p>;

/** Opens the next panel. With any number open there is no next one, so one of those closes. */
function getDetour({ accordionMode, expanded, items }: SettingsFor<"animated-accordion">) {
  const [first] = expanded;

  if (first !== undefined && accordionMode === "multiple") {
    return expanded.slice(1);
  }

  const next = items[(items.findIndex(({ id }) => id === first) + 1) % items.length];
  return next && next.id !== first ? [next.id] : [];
}

export function AnimatedAccordionStage({
  change,
  motion: { collapsible, mode, ...motion },
  settings,
  take,
}: StageProps<"animated-accordion">) {
  const [away, end] = useDetour(take, motion.duration + motion.exitDuration + 600);
  const expanded = away ? getDetour(settings) : settings.expanded;
  const open = (ids: readonly string[]) => {
    end();
    change({ expanded: ids.map(Number) });
  };
  const props = {
    ...motion,
    "aria-label": "Questions and answers",
    children: getBody,
    className: "bench-accordion",
    getLabel: getTitle,
    getValue,
    headingLevel: 3,
    items: settings.items,
  } as const;

  return mode === "multiple" ? (
    <AnimatedAccordion
      {...props}
      mode="multiple"
      value={expanded.map(String)}
      onValueChange={open}
    />
  ) : (
    <AnimatedAccordion
      {...props}
      collapsible={collapsible}
      value={expanded[0]?.toString()}
      onValueChange={(value) => {
        open(value === undefined ? [] : [value]);
      }}
    />
  );
}
