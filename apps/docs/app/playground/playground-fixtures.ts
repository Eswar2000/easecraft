import type { ComponentSlug } from "easecraft-registry";

import type { Field, FieldValue } from "./fields";
import {
  changePlaygroundState,
  getDefaultPlaygroundState,
  getPlaygroundFields,
  type PlaygroundState,
} from "./playground-state";

/* Settings for tests. They come from the definitions, so a new component is covered from the start. */

const awkward = [
  `It's "quoted" & <b>{braced}</b> \\ done`,
  "Both 'single' and \"double\"",
  "Long enough that it cannot stay on the line that it starts on, whatever is before it.",
  " Spaces  around ",
  "Größe &amp; Ärger",
];

/** A value at the lower or the upper end of what a field allows. */
export function getExtreme(field: Field, last: boolean): FieldValue {
  switch (field.kind) {
    case "choice":
      return field.options.at(last ? -1 : 0)?.[0] ?? field.fallback;
    case "easing":
      return last ? "outBack(1.7)" : "linear";
    case "items":
      return Array.from({ length: last ? field.max : 2 }, (_, id) => ({
        id,
        text: field.textLength === undefined ? "" : (awkward[(id + 2) % awkward.length] ?? ""),
        title: (awkward[id % awkward.length] ?? "").slice(0, field.titleLength),
      }));
    case "number":
      return last ? 1_234.5 : -40;
    case "pick":
      return 1;
    case "picks":
      return last ? [0, 1] : [];
    case "range":
      return last ? field.max : field.min;
    case "text":
      return awkward[last ? 2 : 0] ?? "";
    case "toggle":
      return last;
  }
}

/** Every setting of a component at once at one end of what it allows. */
export function getExtremeState(component: ComponentSlug, last: boolean): PlaygroundState {
  return changePlaygroundState(
    getDefaultPlaygroundState(component),
    Object.fromEntries(
      Object.entries(getPlaygroundFields(component)).map(([name, field]) => [
        name,
        getExtreme(field, last),
      ]),
    ),
  );
}
