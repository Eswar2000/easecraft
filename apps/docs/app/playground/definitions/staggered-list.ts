import { items } from "../fields";
import { quote } from "../printer";
import {
  boundInterval,
  define,
  delay,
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
  toSlugs,
} from "./definition";

export const staggeredList = define({
  fields: {
    items: items({
      fallback: ["Story", "Layout", "Keys", "Tweens", "Ink", "Paint"],
      label: "Items",
      max: 8,
      noun: "item",
      titleLength: 20,
    }),
    stagger: interval,
    maxDelay,
    order,
    delay: delay("Before the first one comes in."),
    preset,
    duration,
    distance,
    easing: enterEasing,
    exitDuration,
    exitEasing,
    reorderEasing,
  },
  groups: [
    { fields: ["items"], title: "Content" },
    { fields: ["stagger", "maxDelay", "order", "delay"], title: "Taking turns" },
    { fields: ["preset", "duration", "distance", "easing"], title: "Coming in" },
    { fields: ["exitDuration", "exitEasing", "reorderEasing"], folded: true, title: "Leaving" },
  ],
  idle: (settings) => (settings.preset === "fade" ? ["distance"] : []),
  example: (settings) => {
    const ids = toSlugs(settings.items, "item");

    return {
      children: [{ code: "{(item) => <span>{item.label}</span>}" }],
      data: [
        {
          entries: settings.items.map(({ title }, index) => [
            ["id", quote(ids[index] ?? "")],
            ["label", quote(title)],
          ]),
          name: "items",
        },
      ],
      props: [
        ["getKey", "{(item) => item.id}"],
        ["items", "{items}"],
      ],
    };
  },
  tracks: (settings) => [
    {
      duration: settings.duration,
      easing: settings.easing,
      label: "They come in",
      leads: true,
      start: settings.delay,
      turns: {
        count: settings.items.length,
        interval: boundInterval(settings.items.length, settings.stagger, settings.maxDelay),
        reversed: settings.order === "reverse",
      },
    },
    { duration: settings.exitDuration, easing: settings.exitEasing, label: "One leaves" },
    {
      duration: settings.duration,
      easing: settings.reorderEasing,
      label: "The rest close up",
      start: settings.exitDuration,
    },
  ],
});
