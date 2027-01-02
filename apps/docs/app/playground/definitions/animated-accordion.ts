import { choice, items, picks, toggle, vary } from "../fields";
import { attribute, quote } from "../printer";
import { define, duration, enterEasing, exitDuration, exitEasing, toSlugs } from "./definition";

export const animatedAccordion = define({
  fields: {
    items: items({
      fallback: [
        [
          "How tall is a panel?",
          "As tall as its words. It is measured first, so you never set a height.",
        ],
        ["What if I change my mind?", "Press again. It turns around from wherever it is."],
        [
          "Where does the focus go?",
          "It stays on the heading. A panel that closes is out of its reach.",
        ],
      ],
      label: "Items",
      max: 5,
      noun: "panel",
      textLength: 240,
      titleLength: 40,
    }),
    accordionMode: choice({
      fallback: "single",
      label: "Mode",
      options: [
        ["single", "One at a time"],
        ["multiple", "Any number"],
      ],
      prop: "mode",
      standard: "single",
    }),
    expanded: picks({
      aliases: { interruption: 2, lifecycle: 0, semantics: 1 },
      fallback: [0],
      from: "items",
      hint: "Opening a panel on the stage changes it too.",
      label: "Starts with",
    }),
    collapsible: toggle({
      fallback: true,
      label: "Collapsible, so that all can be closed",
      prop: "collapsible",
      standard: true,
    }),
    duration,
    easing: enterEasing,
    exitDuration: vary(exitDuration, { plays: true }),
    exitEasing: vary(exitEasing, { plays: true }),
  },
  groups: [
    { fields: ["items", "accordionMode", "expanded", "collapsible"], title: "Panels" },
    { fields: ["duration", "easing"], title: "Opening" },
    { fields: ["exitDuration", "exitEasing"], title: "Closing" },
  ],
  idle: (settings) => (settings.accordionMode === "multiple" ? ["collapsible"] : []),
  settle: ({ accordionMode, expanded, items: entries }) => ({
    expanded:
      accordionMode === "single"
        ? expanded.slice(0, 1)
        : entries.flatMap(({ id }) => (expanded.includes(id) ? [id] : [])),
  }),
  example: (settings) => {
    const ids = toSlugs(settings.items, "panel");
    const open = settings.items.flatMap(({ id }, index) =>
      settings.expanded.includes(id) ? [ids[index] ?? ""] : [],
    );

    return {
      children: [{ code: "{(panel) => <p>{panel.text}</p>}" }],
      data: [
        {
          entries: settings.items.map((item, index) => [
            ["id", quote(ids[index] ?? "")],
            ["title", quote(item.title)],
            ["text", quote(item.text)],
          ]),
          name: "panels",
        },
      ],
      props: [
        ["aria-label", attribute("Questions and answers")],
        ...(open.length === 0
          ? []
          : settings.accordionMode === "multiple"
            ? [["defaultValue", `{[${open.map(quote).join(", ")}]}`] as const]
            : [["defaultValue", attribute(open[0] ?? "")] as const]),
        ["getLabel", "{(panel) => panel.title}"],
        ["getValue", "{(panel) => panel.id}"],
        ["items", "{panels}"],
      ],
    };
  },
  tracks: (settings) => [
    { duration: settings.duration, easing: settings.easing, label: "A panel opens", leads: true },
    {
      duration: settings.exitDuration,
      easing: settings.exitEasing,
      label: "A panel closes",
      leads: true,
    },
  ],
});
