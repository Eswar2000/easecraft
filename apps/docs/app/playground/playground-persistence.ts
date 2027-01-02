import { isComponentSlug, type ComponentSlug } from "easecraft-registry";

import { writeField } from "./fields";
import {
  getChangedFields,
  getPlaygroundFields,
  parsePlaygroundState,
  toSettings,
  type PlaygroundState,
} from "./playground-state";

export const playgroundStorageKey = "easecraft:playground:v1";
export const playgroundUrlVersion = "1";

export type PlaygroundSearchParams = Readonly<
  Record<string, string | readonly string[] | undefined>
>;

/** Opens a component in the playground with its default example. */
export function getPlaygroundHref(component: ComponentSlug): string {
  return `/playground?v=${playgroundUrlVersion}&component=${component}`;
}

/** Undefined when the parameters do not name a component, or come from another version. */
export function decodePlaygroundSearchParams(
  params: PlaygroundSearchParams | URLSearchParams,
): PlaygroundState | undefined {
  const values =
    params instanceof URLSearchParams
      ? // The first one counts, as in what the server gets.
        Object.fromEntries([...params].reverse())
      : Object.fromEntries(
          Object.entries(params).map(([name, value]) => [
            name,
            typeof value === "object" ? value[0] : value,
          ]),
        );
  const { component = "", v = playgroundUrlVersion } = values;

  return v === playgroundUrlVersion && isComponentSlug(component)
    ? parsePlaygroundState(values)
    : undefined;
}

/**
 * Leaves out what is at its default, so links stay short. That makes the defaults part of the
 * contract: changing one changes what every link shows that left it out.
 */
export function encodePlaygroundSearchParams(state: PlaygroundState): URLSearchParams {
  const params = new URLSearchParams({ v: playgroundUrlVersion, component: state.component });
  const settings = toSettings(state);
  const fields = getPlaygroundFields(state.component);

  for (const name of getChangedFields(state)) {
    const field = fields[name];
    const value = settings[name];

    if (field && value !== undefined) {
      params.set(name, writeField(field, value, settings));
    }
  }

  return params;
}

export function buildPlaygroundShareUrl(state: PlaygroundState, currentUrl: string): string {
  const url = new URL(currentUrl);
  url.pathname = "/playground";
  url.search = encodePlaygroundSearchParams(state).toString();
  url.hash = "";
  return url.toString();
}

export function serializePlaygroundStorage(state: PlaygroundState): string {
  return JSON.stringify(state);
}

export function decodePlaygroundStorage(
  value: string | null | undefined,
): PlaygroundState | undefined {
  try {
    const stored: unknown = JSON.parse(value ?? "null");

    return typeof stored === "object" &&
      stored !== null &&
      "version" in stored &&
      stored.version === 1 &&
      "component" in stored &&
      typeof stored.component === "string" &&
      isComponentSlug(stored.component)
      ? parsePlaygroundState(stored)
      : undefined;
  } catch {
    return undefined;
  }
}
