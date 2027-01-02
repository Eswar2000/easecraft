"use client";

import { AnimatedTabs } from "easecraft";

import type { Item } from "../fields";
import { useDetour, type StageProps } from "./stage";

const getTitle = ({ title }: Item) => title;
const getValue = ({ id }: Item) => id.toString();

export function AnimatedTabsStage({ change, motion, settings, take }: StageProps<"animated-tabs">) {
  const [away, end] = useDetour(take, motion.duration + 600);
  const open = settings.items.findIndex(({ id }) => id === settings.tab);
  const shown = settings.items[(open + (away ? 1 : 0)) % settings.items.length];

  return (
    <AnimatedTabs
      {...motion}
      aria-label="Stages of a story"
      className="bench-tabs"
      getLabel={getTitle}
      getValue={getValue}
      items={settings.items}
      value={(shown?.id ?? settings.tab).toString()}
      onValueChange={(value) => {
        end();
        change({ tab: Number(value) });
      }}
    >
      {({ text }) => <p className="bench-line">{text}</p>}
    </AnimatedTabs>
  );
}
