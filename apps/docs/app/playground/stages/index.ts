"use client";

import type { ComponentSlug } from "easecraft-registry";
import type { ComponentType } from "react";

import { AnimatedAccordionStage } from "./animated-accordion";
import { AnimatedTabsStage } from "./animated-tabs";
import { FilterGridStage } from "./filter-grid";
import { MotionDialogStage } from "./motion-dialog";
import { NumberTickerStage } from "./number-ticker";
import { ScrollRevealStage } from "./scroll-reveal";
import type { StageProps } from "./stage";
import { StaggeredListStage } from "./staggered-list";
import { TextRevealStage } from "./text-reveal";
import { ToastStackStage } from "./toast-stack";

/** What each component is shown with. Every component of the registry needs an entry here too. */
export const stages: { readonly [Slug in ComponentSlug]: ComponentType<StageProps<Slug>> } = {
  "animated-accordion": AnimatedAccordionStage,
  "animated-tabs": AnimatedTabsStage,
  "filter-grid": FilterGridStage,
  "motion-dialog": MotionDialogStage,
  "number-ticker": NumberTickerStage,
  "scroll-reveal": ScrollRevealStage,
  "staggered-list": StaggeredListStage,
  "text-reveal": TextRevealStage,
  "toast-stack": ToastStackStage,
};
