import type { ComponentSlug } from "easecraft-registry";

import type { PropsOf, SettingsOf } from "../fields";
import { animatedAccordion } from "./animated-accordion";
import { animatedTabs } from "./animated-tabs";
import type { Definition } from "./definition";
import { filterGrid } from "./filter-grid";
import { motionDialog } from "./motion-dialog";
import { numberTicker } from "./number-ticker";
import { scrollReveal } from "./scroll-reveal";
import { staggeredList } from "./staggered-list";
import { textReveal } from "./text-reveal";
import { toastStack } from "./toast-stack";

/** Every component of the registry needs an entry here, or the type check fails. */
export const definitions = {
  "animated-accordion": animatedAccordion,
  "animated-tabs": animatedTabs,
  "filter-grid": filterGrid,
  "motion-dialog": motionDialog,
  "number-ticker": numberTicker,
  "scroll-reveal": scrollReveal,
  "staggered-list": staggeredList,
  "text-reveal": textReveal,
  "toast-stack": toastStack,
} as const satisfies Readonly<Record<ComponentSlug, Definition>>;

type Definitions = typeof definitions;

export type SettingsFor<Slug extends ComponentSlug> = SettingsOf<Definitions[Slug]["fields"]>;

/** The public props that the settings of a component add up to. */
export type PropsFor<Slug extends ComponentSlug> = PropsOf<Definitions[Slug]["fields"]>;
