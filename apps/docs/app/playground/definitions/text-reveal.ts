import { choice, text, vary } from "../fields";
import { words } from "../printer";
import { define, delay, distance, duration, enterEasing, interval, preset } from "./definition";

/** How many turns a text takes. Only the stage knows how many lines it breaks into. */
function countUnits(content: string, split: string, lines: number): number {
  const parts = content.split(/\s+/u).filter(Boolean);
  return split === "lines" ? lines : split === "words" ? parts.length : parts.join("").length;
}

const unitNames = { characters: "Letters", lines: "Lines", words: "Words" } as const;

export const textReveal = define({
  fields: {
    text: text({
      fallback: "Motion should explain what changed.",
      label: "Text",
      maxLength: 160,
      plays: true,
      rows: 3,
    }),
    split: choice({
      fallback: "words",
      label: "Split",
      options: [
        ["lines", "Lines"],
        ["words", "Words"],
        ["characters", "Letters"],
      ],
      plays: true,
      prop: "split",
      standard: "words",
    }),
    duration,
    stagger: vary(interval, {
      hint: "From the start of one to the start of the next.",
      label: "Stagger",
      prop: "stagger",
    }),
    delay: delay("Before the first one starts."),
    preset,
    distance,
    easing: enterEasing,
  },
  groups: [
    { fields: ["text", "split"], title: "Content" },
    { fields: ["duration", "stagger", "delay"], title: "Timing" },
    { fields: ["preset", "distance", "easing"], title: "Movement" },
  ],
  idle: (settings) => (settings.preset === "fade" ? ["distance"] : []),
  example: (settings) => ({ children: [words(settings.text)] }),
  tracks: (settings, { lines }) => [
    {
      duration: settings.duration,
      easing: settings.easing,
      label: unitNames[settings.split],
      leads: true,
      start: settings.delay,
      turns: {
        count: Math.max(1, countUnits(settings.text, settings.split, lines)),
        interval: settings.stagger,
      },
    },
  ],
});
