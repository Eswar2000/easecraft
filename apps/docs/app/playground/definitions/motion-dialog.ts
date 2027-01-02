import { choice, range, text, toggle } from "../fields";
import { words } from "../printer";
import { define, distance, duration, enterEasing, exitDuration, exitEasing } from "./definition";

const standardBackdrop = 52;

const places = { bottom: "end center", center: undefined, top: "start center" } as const;

/** The styles for the two settings that have no prop of their own. */
export function getDialogStyles(place: keyof typeof places, backdrop: number) {
  const placeItems = places[place];

  return {
    overlayStyle:
      backdrop === standardBackdrop
        ? undefined
        : { background: `rgb(0 0 0 / ${backdrop.toString()}%)` },
    positionerStyle: placeItems === undefined ? undefined : { placeItems },
  };
}

const toValue = (style: Readonly<Record<string, string>>) => ({
  entries: Object.entries(style).map(([key, value]) => [key, `"${value}"`] as const),
});

export const motionDialog = define({
  fields: {
    trigger: text({ fallback: "Delete the draft", label: "Trigger", maxLength: 30 }),
    title: text({
      fallback: "Delete this draft?",
      label: "Title",
      maxLength: 60,
      prop: "title",
    }),
    description: text({
      fallback: "There is no way to get it back.",
      label: "Description",
      maxLength: 160,
      prop: "description",
      rows: 2,
      standard: "",
    }),
    closeLabel: text({
      fallback: "Keep it",
      label: "Close label",
      maxLength: 30,
      prop: "closeLabel",
      standard: "Close",
    }),
    dismissible: toggle({
      fallback: true,
      label: "Dismissible with Escape or a click outside",
      prop: "dismissible",
      standard: true,
    }),
    place: choice({
      fallback: "center",
      hint: "Sets positionerStyle.",
      label: "Place",
      options: [
        ["top", "Top"],
        ["center", "Center"],
        ["bottom", "Bottom"],
      ],
    }),
    backdrop: range({
      fallback: standardBackdrop,
      hint: "Sets overlayStyle.",
      label: "Backdrop",
      max: 90,
      min: 0,
      step: 2,
      unit: "%",
    }),
    duration,
    distance,
    easing: enterEasing,
    exitDuration,
    exitEasing,
  },
  groups: [
    { fields: ["trigger", "title", "description", "closeLabel"], title: "Words" },
    { fields: ["dismissible", "place", "backdrop"], title: "Behavior" },
    { fields: ["duration", "distance", "easing"], title: "Opening" },
    { fields: ["exitDuration", "exitEasing"], title: "Closing" },
  ],
  example: ({ backdrop, place, trigger }) => {
    const { overlayStyle, positionerStyle } = getDialogStyles(place, backdrop);

    return {
      children: [
        {
          element: {
            children: [{ text: "Delete it" }],
            name: "button",
            props: [
              ["type", '"button"'],
              ["onClick", "{() => {\n  setOpen(false);\n}}"],
            ],
          },
        },
      ],
      props: [
        ["open", "{open}"],
        ...(overlayStyle ? [["overlayStyle", toValue(overlayStyle)] as const] : []),
        ...(positionerStyle ? [["positionerStyle", toValue(positionerStyle)] as const] : []),
        [
          "trigger",
          {
            element: { children: [words(trigger)], name: "button", props: [["type", '"button"']] },
          },
        ],
        ["onOpenChange", "{setOpen}"],
      ],
      react: ["useState"],
      setup: ["const [open, setOpen] = useState(false);"],
    };
  },
  tracks: (settings) => [
    { duration: settings.duration, easing: settings.easing, label: "It opens", leads: true },
    { duration: settings.exitDuration, easing: settings.exitEasing, label: "It closes" },
  ],
});
