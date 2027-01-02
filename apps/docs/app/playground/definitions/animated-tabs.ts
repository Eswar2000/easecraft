import { choice, items, pick, toggle, vary } from "../fields";
import { attribute, quote } from "../printer";
import { define, distance, duration, enterEasing, toSlugs } from "./definition";

export const animatedTabs = define({
  fields: {
    items: items({
      fallback: [
        ["Brief", "Say what changed, and where to look."],
        ["Edits", "Cut whatever moves for its own sake."],
        ["Proof", "Play it once more with motion turned off."],
      ],
      label: "Items",
      max: 5,
      noun: "tab",
      textLength: 120,
      titleLength: 20,
    }),
    tab: pick({
      aliases: { activity: 1, metrics: 2, overview: 0 },
      fallback: 0,
      from: "items",
      hint: "Opening a tab on the stage changes it too.",
      label: "Starts with",
    }),
    duration,
    distance: vary(distance, {
      fallback: 4,
      hint: "How far a panel slides in, from the side you moved towards.",
      token: ["distance", "small"],
    }),
    easing: vary(enterEasing, { fallback: "move", hint: "For the marker.", standard: "move" }),
    panelEasing: vary(enterEasing, {
      hint: "For the panel.",
      label: "Panel easing",
      prop: "panelEasing",
    }),
    orientation: choice({
      fallback: "horizontal",
      label: "Orientation",
      options: [
        ["horizontal", "Horizontal"],
        ["vertical", "Vertical"],
      ],
      prop: "orientation",
      standard: "horizontal",
    }),
    activationMode: choice({
      fallback: "automatic",
      hint: "Automatic opens a tab as the arrow keys reach it. Manual waits for Enter or Space.",
      label: "Activation mode",
      options: [
        ["automatic", "Automatic"],
        ["manual", "Manual"],
      ],
      prop: "activationMode",
      standard: "automatic",
    }),
    loop: toggle({
      fallback: true,
      label: "Loop from the last tab to the first",
      prop: "loop",
      standard: true,
    }),
  },
  groups: [
    { fields: ["items", "tab"], title: "Tabs" },
    { fields: ["duration", "distance", "easing", "panelEasing"], title: "Changing tabs" },
    { fields: ["orientation", "activationMode", "loop"], title: "Layout and keyboard" },
  ],
  example: (settings) => {
    const ids = toSlugs(settings.items, "tab");
    const open = settings.items.findIndex(({ id }) => id === settings.tab);

    return {
      children: [{ code: "{(tab) => <p>{tab.text}</p>}" }],
      data: [
        {
          entries: settings.items.map((item, index) => [
            ["id", quote(ids[index] ?? "")],
            ["label", quote(item.title)],
            ["text", quote(item.text)],
          ]),
          name: "tabs",
        },
      ],
      props: [
        ["aria-label", attribute("Stages of a story")],
        ...(open > 0 ? [["defaultValue", attribute(ids[open] ?? "")] as const] : []),
        ["getLabel", "{(tab) => tab.label}"],
        ["getValue", "{(tab) => tab.id}"],
        ["items", "{tabs}"],
      ],
    };
  },
  tracks: (settings) => [
    {
      duration: settings.duration,
      easing: settings.easing,
      label: "The marker moves",
      leads: true,
    },
    {
      duration: settings.duration,
      easing: settings.panelEasing,
      label: "The panel follows",
      leads: true,
    },
  ],
});
