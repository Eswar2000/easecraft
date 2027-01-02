import { choice, items, range, toggle, vary } from "../fields";
import { quote } from "../printer";
import {
  define,
  distance,
  duration,
  enterEasing,
  exitDuration,
  exitEasing,
  toSlugs,
} from "./definition";

const positions = {
  "bottom-left": { bottom: 16, left: 16, right: "auto", top: "auto" },
  "bottom-right": { bottom: 16, top: "auto" },
  "top-left": { left: 16, right: "auto" },
  "top-right": undefined,
} as const;

/** ToastStack stands at the top right by itself. Everywhere else it takes a style. */
export function getToastPosition(
  position: keyof typeof positions,
): Readonly<Record<string, number | string>> | undefined {
  return positions[position];
}

export const noticeAction = { altText: "Undo it in the history", label: "Undo" } as const;

// A notice comes in when it is sent. Tuning how it does must not send any.
const plays = false;

export const toastStack = define({
  fields: {
    items: items({
      fallback: [
        ["Page saved", "Your changes are safe."],
        ["Ann replied", "Looks good to me."],
        ["You are offline", "Changes stay on this device for now."],
      ],
      label: "Items",
      max: 5,
      noun: "notice",
      textLength: 120,
      titleLength: 40,
    }),
    action: toggle({ fallback: false, label: "With a button to undo" }),
    priority: choice({
      fallback: "polite",
      hint: "When a screen reader announces them.",
      label: "Priority",
      options: [
        ["polite", "In a pause"],
        ["assertive", "At once"],
      ],
    }),
    position: choice({
      fallback: "top-right",
      hint: "Sets viewportStyle.",
      label: "Position",
      menu: true,
      options: [
        ["top-right", "Top right"],
        ["top-left", "Top left"],
        ["bottom-right", "Bottom right"],
        ["bottom-left", "Bottom left"],
      ],
    }),
    toastLimit: range({
      fallback: 2,
      hint: "How many show at a time. The rest wait.",
      label: "Limit",
      max: 5,
      min: 1,
      prop: "limit",
      standard: 3,
      step: 1,
      unit: "",
    }),
    toastTimeout: range({
      fallback: 10_000,
      hint: "How long each one stays. Its time stops while someone points at the stack.",
      label: "Duration",
      max: 15_000,
      min: 2_000,
      prop: "duration",
      scale: 1_000,
      standard: 5_000,
      step: 1_000,
      unit: "s",
    }),
    swipeDirection: choice({
      fallback: "right",
      label: "Swipe direction",
      options: [
        ["left", "Left"],
        ["right", "Right"],
        ["up", "Up"],
        ["down", "Down"],
      ],
      prop: "swipeDirection",
      standard: "right",
    }),
    duration: vary(duration, { label: "Entry duration", plays, prop: "entryDuration" }),
    distance: vary(distance, { hint: "How far it slides in, and out again.", plays }),
    easing: vary(enterEasing, { plays }),
    exitDuration,
    exitEasing,
    reflowDuration: vary(duration, {
      hint: "For those that close the gap.",
      label: "Reflow duration",
      plays,
      prop: "reflowDuration",
    }),
    reflowEasing: vary(enterEasing, {
      fallback: "move",
      label: "Reflow easing",
      plays,
      prop: "reflowEasing",
      standard: "move",
    }),
  },
  groups: [
    { fields: ["items", "action", "priority"], title: "Notices" },
    { fields: ["position", "toastLimit", "toastTimeout", "swipeDirection"], title: "Stack" },
    { fields: ["duration", "distance", "easing"], title: "Coming in" },
    {
      fields: ["exitDuration", "exitEasing", "reflowDuration", "reflowEasing"],
      folded: true,
      title: "Leaving",
    },
  ],
  example: (settings) => {
    const ids = toSlugs(settings.items, "notice");
    const style = getToastPosition(settings.position);
    const { altText, label } = noticeAction;

    return {
      data: [
        {
          entries: settings.items.map(({ text, title }, index) => [
            ["id", quote(ids[index] ?? "")],
            ["title", quote(title)],
            ...(text === "" ? [] : [["description", quote(text)] as const]),
            ...(settings.priority === "polite"
              ? []
              : [["priority", quote(settings.priority)] as const]),
            ...(settings.action
              ? [["action", `{ altText: "${altText}", label: "${label}" }`] as const]
              : []),
          ]),
          name: "notices",
          type: "readonly ToastStackItem[]",
        },
      ],
      leading: {
        children: [{ text: "Show the notices" }],
        name: "button",
        props: [
          ["type", '"button"'],
          ["onClick", "{() => {\n  setItems(notices);\n}}"],
        ],
      },
      props: [
        ["items", "{items}"],
        ...(style
          ? [
              [
                "viewportStyle",
                {
                  entries: Object.entries(style).map(
                    ([key, value]) =>
                      [key, typeof value === "string" ? quote(value) : value.toString()] as const,
                  ),
                },
              ] as const,
            ]
          : []),
        [
          "onDismiss",
          [
            "{(id) => {",
            "  setItems((current) => current.filter((item) => item.id !== id));",
            "}}",
          ].join("\n"),
        ],
      ],
      react: ["useState"],
      setup: ["const [items, setItems] = useState<readonly ToastStackItem[]>([]);"],
      types: ["ToastStackItem"],
    };
  },
  tracks: (settings) => [
    { duration: settings.duration, easing: settings.easing, label: "One comes in", leads: true },
    { duration: settings.exitDuration, easing: settings.exitEasing, label: "One leaves" },
    {
      duration: settings.reflowDuration,
      easing: settings.reflowEasing,
      label: "The rest close up",
      start: settings.exitDuration,
    },
  ],
});
