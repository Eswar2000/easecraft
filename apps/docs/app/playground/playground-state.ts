import { isComponentSlug, type ComponentSlug } from "easecraft-registry";

import { definitions, type SettingsFor } from "./definitions";
import type { Definition } from "./definitions/definition";
import {
  choice,
  readField,
  toggle,
  writeField,
  type FieldMap,
  type FieldValue,
  type Item,
  type Settings,
  type SettingsOf,
} from "./fields";

/** How the stage and the code are shown, which is the same for every component. */
export const viewFields = {
  codeMode: choice({
    fallback: "package",
    label: "Code",
    options: [
      ["package", "Package React"],
      ["copy-source", "Copy source"],
      ["token-override", "Token overrides"],
    ],
  }),
  contrast: choice({
    fallback: "paper",
    label: "Background",
    options: [
      ["paper", "Paper"],
      ["ink", "Ink"],
      ["signal", "Signal"],
    ],
  }),
  reducedMotion: toggle({ fallback: false, label: "Reduce motion", plays: true }),
  viewport: choice({
    fallback: "desktop",
    label: "Width",
    options: [
      ["mobile", "Phone"],
      ["tablet", "Tablet"],
      ["desktop", "Full"],
    ],
  }),
};

export type PlaygroundView = SettingsOf<typeof viewFields>;
export type PlaygroundCodeMode = PlaygroundView["codeMode"];

/** Flat, because links and stored sessions have always been. */
export type PlaygroundState<Slug extends ComponentSlug = ComponentSlug> = {
  readonly [Name in Slug]: PlaygroundView &
    SettingsFor<Name> & { readonly component: Name; readonly version: 1 };
}[Slug];

/** A definition without the exact types of its settings, for code that treats all alike. */
export function getDefinition(component: ComponentSlug): Definition {
  return definitions[component];
}

export function getPlaygroundFields(component: ComponentSlug): FieldMap {
  return { ...viewFields, ...definitions[component].fields };
}

/** Keeps picks among the items there are, then applies the component's own rules. */
function settle(component: ComponentSlug, settings: Settings): Settings {
  const definition = getDefinition(component);
  const next: Record<string, FieldValue> = { ...settings };

  for (const [name, field] of Object.entries(definition.fields)) {
    if (field.kind === "pick" || field.kind === "picks") {
      const ids = (next[field.from] as readonly Item[]).map(({ id }) => id);
      const picked = next[name] as number | readonly number[];

      if (typeof picked === "number") {
        next[name] = ids.includes(picked) ? picked : (ids[0] ?? picked);
      } else if (!picked.every((id) => ids.includes(id))) {
        next[name] = picked.filter((id) => ids.includes(id));
      }
    }
  }

  return { ...next, ...(definition.settle?.(next) as Settings | undefined) };
}

/** Turns anything into a valid state. What is missing or makes no sense becomes the default. */
export function parsePlaygroundState(value: unknown): PlaygroundState {
  const input = (typeof value === "object" && value !== null ? value : {}) as Readonly<
    Record<string, unknown>
  >;
  const slug = input["component"];
  const component = typeof slug === "string" && isComponentSlug(slug) ? slug : "text-reveal";
  const settings = Object.fromEntries(
    Object.entries(getPlaygroundFields(component)).map(([name, field]) => [
      name,
      readField(field, input[name]),
    ]),
  );

  return { ...settle(component, settings), component, version: 1 } as unknown as PlaygroundState;
}

export function getDefaultPlaygroundState<Slug extends ComponentSlug>(
  component: Slug,
): PlaygroundState<Slug> {
  return parsePlaygroundState({ component }) as unknown as PlaygroundState<Slug>;
}

/** Applies changes. Values that did not change stay the same objects, so nothing restarts. */
export function changePlaygroundState(
  state: PlaygroundState,
  changes: Readonly<Record<string, FieldValue | undefined>>,
): PlaygroundState {
  const fields = getPlaygroundFields(state.component);
  const read = Object.entries(changes).flatMap(([name, value]) => {
    const field = fields[name];
    return field && value !== undefined ? [[name, readField(field, value)] as const] : [];
  });

  return {
    ...state,
    ...settle(state.component, { ...toSettings(state), ...Object.fromEntries(read) }),
  };
}

/** The settings by name, for code that goes through the fields. */
export function toSettings(state: PlaygroundState): Settings {
  return state;
}

/** The names of the fields that are not at their default. */
export function getChangedFields(state: PlaygroundState): ReadonlySet<string> {
  const defaults = toSettings(getDefaultPlaygroundState(state.component));
  const settings = toSettings(state);

  return new Set(
    Object.entries(getPlaygroundFields(state.component)).flatMap(([name, field]) => {
      const [value, standard] = [settings[name], defaults[name]];
      return value !== undefined &&
        standard !== undefined &&
        value !== standard &&
        writeField(field, value, settings) !== writeField(field, standard, defaults)
        ? [name]
        : [];
    }),
  );
}

/** The fields that do something with these settings. */
export function getActiveFields(state: PlaygroundState): FieldMap {
  const definition = getDefinition(state.component);
  const idle = definition.idle?.(toSettings(state)) ?? [];

  return Object.fromEntries(
    Object.entries(definition.fields).filter(([name]) => !idle.includes(name)),
  );
}
