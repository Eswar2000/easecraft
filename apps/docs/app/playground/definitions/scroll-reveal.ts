import { items, range, toggle, vary } from "../fields";
import { attribute, quote } from "../printer";
import { define, delay, distance, duration, enterEasing, preset, toSlugs } from "./definition";

const standardMargin = -10;

/** ScrollReveal takes an IntersectionObserver margin. The playground moves its lower edge. */
export function getRootMargin(margin: number): string {
  return `0px 0px ${margin.toString()}% 0px`;
}

export const scrollReveal = define({
  fields: {
    items: items({
      fallback: ["This waited until you got here.", "So did this.", "And this was the last one."],
      label: "Lines",
      max: 5,
      noun: "line",
      titleLength: 60,
    }),
    threshold: range({
      fallback: 0.25,
      hint: "How much of it has to show, from 0 for the first pixel to 1 for all of it.",
      label: "Threshold",
      max: 1,
      min: 0,
      plays: true,
      prop: "threshold",
      standard: 0.15,
      step: 0.05,
      unit: "",
    }),
    revealMargin: range({
      aliases: { balanced: -10, early: 10, late: -30 },
      fallback: standardMargin,
      hint: "Moves the line where reveals start. Below zero it is further up.",
      label: "Root margin",
      max: 20,
      min: -50,
      plays: true,
      step: 5,
      unit: "%",
    }),
    once: toggle({
      fallback: true,
      label: "Once, and not every time it comes back",
      plays: true,
      prop: "once",
      standard: true,
    }),
    preset,
    duration,
    delay: delay("After it has come into view."),
    distance: vary(distance, {
      hint: "How far it rises into place. Below zero it comes down instead.",
      min: -48,
    }),
    easing: enterEasing,
  },
  groups: [
    { fields: ["items"], title: "Content" },
    { fields: ["threshold", "revealMargin", "once"], title: "Trigger" },
    { fields: ["preset", "duration", "delay", "distance", "easing"], title: "Movement" },
  ],
  idle: (settings) => (settings.preset === "fade" ? ["distance"] : []),
  example: (settings) => {
    const ids = toSlugs(settings.items, "line");

    return {
      children: [{ code: "{line.text}" }],
      data: [
        {
          entries: settings.items.map(({ title }, index) => [
            ["id", quote(ids[index] ?? "")],
            ["text", quote(title)],
          ]),
          name: "lines",
        },
      ],
      each: ["lines", "line"],
      props: [
        ["as", attribute("p")],
        ["key", "{line.id}"],
        ...(settings.revealMargin === standardMargin
          ? []
          : [["rootMargin", attribute(getRootMargin(settings.revealMargin))] as const]),
      ],
    };
  },
  tracks: (settings) => [
    {
      duration: settings.duration,
      easing: settings.easing,
      label: "A line comes in",
      start: settings.delay,
    },
  ],
});
