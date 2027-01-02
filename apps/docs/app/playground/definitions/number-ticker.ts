import { choice, number, range, text, vary } from "../fields";
import { define, delay, duration, enterEasing } from "./definition";

const limits = { max: 1_000_000, min: -1_000_000, step: 0.01 } as const;

/** NumberTicker takes any Intl options. The playground sets the one that matters while it counts. */
export function getNumberFormat(decimals: number): Intl.NumberFormatOptions {
  return {
    maximumFractionDigits: decimals,
    ...(decimals > 0 ? { minimumFractionDigits: decimals } : {}),
  };
}

export const numberTicker = define({
  fields: {
    from: number({
      ...limits,
      fallback: 0,
      label: "From",
      plays: true,
      prop: "from",
      standard: 0,
    }),
    value: number({ ...limits, fallback: 12_480, label: "Value", prop: "value" }),
    prefix: text({
      fallback: "$",
      label: "Prefix",
      maxLength: 12,
      prop: "prefix",
      standard: "",
    }),
    suffix: text({
      fallback: "",
      label: "Suffix",
      maxLength: 12,
      prop: "suffix",
      standard: "",
    }),
    decimals: range({
      fallback: 0,
      hint: "Sets formatOptions. Without it, decimals show while it counts.",
      label: "Decimals",
      max: 3,
      min: 0,
      step: 1,
      unit: "",
    }),
    locale: choice({
      fallback: "en-US",
      label: "Locale",
      menu: true,
      options: [
        ["en-US", "English, United States"],
        ["de-DE", "German, Germany"],
        ["en-IN", "English, India"],
      ],
      prop: "locale",
    }),
    duration: vary(duration, { fallback: 600 }),
    delay: delay("Before it starts to count."),
    easing: vary(enterEasing, { fallback: "move", standard: "move" }),
    announce: choice({
      fallback: "polite",
      hint: "When a screen reader says the final number. It never reads the ones in between.",
      label: "Announce",
      options: [
        ["off", "Never"],
        ["polite", "In a pause"],
        ["assertive", "At once"],
      ],
      prop: "announce",
      standard: "off",
    }),
  },
  groups: [
    { fields: ["from", "value", "prefix", "suffix", "decimals", "locale"], title: "Number" },
    { fields: ["duration", "delay", "easing"], title: "Timing" },
    { fields: ["announce"], folded: true, title: "Screen readers" },
  ],
  example: ({ decimals }) => ({
    props: [
      [
        "formatOptions",
        {
          entries: Object.entries(getNumberFormat(decimals)).map(
            ([key, value]) => [key, String(value)] as const,
          ),
        },
      ],
    ],
  }),
  tracks: (settings) => [
    {
      duration: settings.duration,
      easing: settings.easing,
      label: "Counts",
      leads: true,
      start: settings.delay,
    },
  ],
});
