import { choice, range, text, vary } from "../fields";
import { quote } from "../printer";
import {
  boundInterval,
  define,
  distance,
  duration,
  enterEasing,
  exitDuration,
  exitEasing,
  interval,
  maxDelay,
  order,
  preset,
  reorderEasing,
} from "./definition";

export const months = [
  { days: 31, name: "Jan" },
  { days: 28, name: "Feb" },
  { days: 31, name: "Mar" },
  { days: 30, name: "Apr" },
  { days: 31, name: "May" },
  { days: 30, name: "Jun" },
  { days: 31, name: "Jul" },
  { days: 31, name: "Aug" },
  { days: 30, name: "Sep" },
  { days: 31, name: "Oct" },
  { days: 30, name: "Nov" },
  { days: 31, name: "Dec" },
] as const;

export type Month = (typeof months)[number];

/** Each test stands here twice, because the generated code has to contain it. */
export const monthFilters = [
  { code: "() => true", label: "All", matches: () => true, value: "all" },
  {
    code: "(month) => month.days === 30",
    label: "30 days",
    matches: ({ days }: Month) => days === 30,
    value: "30",
  },
  {
    code: "(month) => month.days === 31",
    label: "31 days",
    matches: ({ days }: Month) => days === 31,
    value: "31",
  },
  {
    code: "(month) => month.days < 30",
    label: "Shorter",
    matches: ({ days }: Month) => days < 30,
    value: "shorter",
  },
  {
    code: "(month) => month.days > 31",
    label: "Longer",
    matches: () => false,
    value: "longer",
  },
] as const;

export type MonthFilter = (typeof monthFilters)[number]["value"];

/** Where Replay goes before it comes back. */
export function getFilterDetour(filter: MonthFilter): MonthFilter {
  return filter === "all" ? "30" : "all";
}

function countMonths(filter: MonthFilter): number {
  const shown = monthFilters.find(({ value }) => value === filter) ?? monthFilters[0];
  return months.filter((month) => shown.matches(month)).length;
}

export function getGridStyle(columns: number, gap: number) {
  return { gap, gridTemplateColumns: `repeat(${columns.toString()}, minmax(0, 1fr))` };
}

export const filterGrid = define({
  fields: {
    filter: choice<MonthFilter>({
      aliases: { archived: "longer", component: "30", feedback: "31", foundation: "shorter" },
      fallback: "all",
      hint: "Choosing a filter on the stage changes it too.",
      label: "Starts with",
      menu: true,
      options: monthFilters.map(({ label, value }) => [value, label] as const),
    }),
    columns: range({
      fallback: 4,
      hint: "Sets gridStyle, together with the gap.",
      label: "Columns",
      max: 6,
      min: 2,
      step: 1,
      unit: "",
    }),
    gap: range({ fallback: 8, label: "Gap", max: 24, min: 0, step: 1, unit: "px" }),
    empty: text({
      fallback: "No month is longer than that.",
      hint: "Shows when nothing matches, as with “Longer”.",
      label: "Empty",
      maxLength: 80,
      prop: "empty",
      standard: "No items match this filter.",
    }),
    stagger: interval,
    maxDelay,
    order,
    preset,
    duration,
    distance,
    easing: enterEasing,
    exitDuration: vary(exitDuration, { plays: true }),
    exitEasing: vary(exitEasing, { plays: true }),
    reorderEasing: vary(reorderEasing, { plays: true }),
  },
  groups: [
    { fields: ["filter", "columns", "gap", "empty"], title: "Grid" },
    { fields: ["stagger", "maxDelay", "order"], title: "Taking turns" },
    { fields: ["preset", "duration", "distance", "easing"], title: "Coming in" },
    { fields: ["exitDuration", "exitEasing", "reorderEasing"], folded: true, title: "Leaving" },
  ],
  idle: (settings) => (settings.preset === "fade" ? ["distance"] : []),
  example: ({ columns, filter, gap }) => ({
    children: [{ code: "{(month) => <span>{month.name}</span>}" }],
    data: [
      {
        entries: months.map(({ days, name }) => [
          ["name", quote(name)],
          ["days", days.toString()],
        ]),
        name: "months",
      },
      {
        entries: monthFilters.map(({ code, label, value }) => [
          ["label", quote(label)],
          ["value", quote(value)],
          ["matches", code],
        ]),
        name: "filters",
        satisfies: "readonly FilterGridFilter<(typeof months)[number]>[]",
      },
    ],
    props: [
      ...(filter === "all" ? [] : [["defaultValue", `"${filter}"`] as const]),
      ["filters", "{filters}"],
      ["getKey", "{(month) => month.name}"],
      [
        "gridStyle",
        {
          entries: Object.entries(getGridStyle(columns, gap)).map(
            ([key, value]) =>
              [key, typeof value === "string" ? quote(value) : value.toString()] as const,
          ),
        },
      ],
      ["items", "{months}"],
    ],
    types: ["FilterGridFilter"],
  }),
  tracks: (settings) => {
    // One of the two always shows every month, so the months that they differ in all go one way.
    const moving = Math.abs(
      countMonths(settings.filter) - countMonths(getFilterDetour(settings.filter)),
    );
    const turns = {
      count: moving,
      interval: boundInterval(moving, settings.stagger, settings.maxDelay),
      reversed: settings.order === "reverse",
    };
    const leaves = settings.filter === "all";

    return [
      {
        duration: settings.duration,
        easing: settings.easing,
        label: "New ones come in",
        leads: !leaves,
        turns,
      },
      {
        duration: settings.exitDuration,
        easing: settings.exitEasing,
        label: "Others leave",
        leads: leaves,
        turns,
      },
      {
        duration: settings.duration,
        easing: settings.reorderEasing,
        label: "The rest close up",
        leads: leaves,
        start: settings.exitDuration + (turns.count - 1) * turns.interval,
      },
    ];
  },
});
