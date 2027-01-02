import { defaultMotionTokens, type EasingTokens } from "easecraft-tokens";

/** The easing tokens, then two Anime.js easings to show that components take those as well. */
export const easings = [
  "enter",
  "exit",
  "move",
  "emphasized",
  "linear",
  "outBack(1.7)",
] as const satisfies readonly (keyof EasingTokens | (string & Record<never, never>))[];

export type Easing = (typeof easings)[number];

/** What a token stands for, or the easing itself. */
export function resolveEasing(easing: string): string {
  return Object.hasOwn(defaultMotionTokens.easing, easing)
    ? defaultMotionTokens.easing[easing as keyof EasingTokens]
    : easing;
}

/** How far a motion has come at a moment, both from 0 to 1. It may overshoot on the way. */
export function ease(easing: string, time: number): number {
  const [, direction = "", back = "", amount = ""] =
    /^(in|out|inOut)(Back)?\(([\d.]+)\)$/u.exec(resolveEasing(easing)) ?? [];
  const strength = Number(amount);
  const start = (moment: number) =>
    back === "" ? moment ** strength : (strength + 1) * moment ** 3 - strength * moment ** 2;

  switch (direction) {
    case "in":
      return start(time);
    case "out":
      return 1 - start(1 - time);
    case "inOut":
      return time < 0.5 ? start(time * 2) / 2 : 1 - start(2 - time * 2) / 2;
    default:
      return time;
  }
}
