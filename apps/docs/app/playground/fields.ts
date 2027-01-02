import {
  defaultMotionTokens,
  type DistanceTokens,
  type DurationTokens,
  type StaggerTokens,
} from "easecraft-tokens";

import { easings, type Easing } from "./easing";

/*
 * A field is one setting of a component: its control, its limits, its default and the public prop it
 * sets. Fields are plain data. The controls, the links, the stage and the generated code all read
 * them, so none of those has to know any component.
 */

/** A tab, a panel, a notice or a line. */
export interface Item {
  /** Tells items apart while someone edits them. Neither links nor code contain it. */
  readonly id: number;
  readonly text: string;
  readonly title: string;
}

export type FieldValue = boolean | number | string | readonly Item[] | readonly number[];

/** The token a component uses on its own when the prop is left out. */
export type TokenRef =
  | readonly [group: "distance", name: keyof DistanceTokens]
  | readonly [group: "duration", name: keyof DurationTokens]
  | readonly [group: "stagger", name: keyof StaggerTokens];

interface FieldBase<Value extends FieldValue> {
  /** What words in links from before the redesign mean now. */
  readonly aliases?: Readonly<Record<string, number | string>>;
  readonly fallback: Value;
  readonly hint?: string;
  readonly label: string;
  /** Changing it plays the motion again. */
  readonly plays?: boolean;
  /** What the component does without the prop. The code leaves the prop out as well then. */
  readonly standard?: Value;
}

export interface ChoiceField<
  Option extends string = string,
  Prop extends string = string,
> extends FieldBase<Option> {
  readonly kind: "choice";
  /** Shown as a menu, for options that are too long to stand side by side. */
  readonly menu?: boolean;
  readonly options: readonly (readonly [value: Option, label: string])[];
  readonly prop: Prop;
}

export interface EasingField<Prop extends string = string> extends FieldBase<Easing> {
  readonly kind: "easing";
  readonly prop: Prop;
}

export interface ItemsField extends FieldBase<readonly Item[]> {
  readonly kind: "items";
  readonly max: number;
  /** What one of them is called, such as "tab". */
  readonly noun: string;
  readonly prop: "";
  /** Items without a text of their own leave this out. */
  readonly textLength?: number;
  readonly titleLength: number;
}

export interface NumberField<Prop extends string = string> extends FieldBase<number> {
  readonly kind: "number";
  readonly max: number;
  readonly min: number;
  readonly prop: Prop;
  readonly step: number;
}

/** One of the items, by its id. */
export interface PickField extends FieldBase<number> {
  readonly from: string;
  readonly kind: "pick";
  readonly prop: "";
}

/** Any number of the items, by their ids. */
export interface PicksField extends FieldBase<readonly number[]> {
  readonly from: string;
  readonly kind: "picks";
  readonly prop: "";
}

export interface RangeField<Prop extends string = string> extends FieldBase<number> {
  readonly kind: "range";
  readonly max: number;
  readonly min: number;
  readonly prop: Prop;
  /** How many of the value's own units make one of those shown. */
  readonly scale?: number;
  readonly step: number;
  readonly token?: TokenRef;
  readonly unit: string;
}

export interface TextField<Prop extends string = string> extends FieldBase<string> {
  readonly kind: "text";
  readonly maxLength: number;
  readonly prop: Prop;
  readonly rows?: number;
}

export interface ToggleField<Prop extends string = string> extends FieldBase<boolean> {
  readonly kind: "toggle";
  readonly prop: Prop;
}

export type Field =
  | ChoiceField
  | EasingField
  | ItemsField
  | NumberField
  | PickField
  | PicksField
  | RangeField
  | TextField
  | ToggleField;

export type FieldMap = Readonly<Record<string, Field>>;

export type Settings = Readonly<Record<string, FieldValue>>;

export type SettingsOf<Fields extends FieldMap> = {
  readonly [Name in keyof Fields]: Fields[Name]["fallback"];
};

/** The public props that fields set. A component's types check them where its stage spreads them. */
export type PropsOf<Fields extends FieldMap> = {
  readonly [
    Name in keyof Fields as Fields[Name]["prop"] extends "" ? never : Fields[Name]["prop"]
  ]: Fields[Name]["fallback"];
};

/*
 * Builders, which keep the exact name of the prop and the exact options. `NoInfer` stops TypeScript
 * from widening the name to fit the place where the field ends up.
 */

type Options<AnyField extends Field, Prop extends string> = Omit<AnyField, "kind" | "prop"> & {
  readonly prop?: Prop;
};

export function choice<const Option extends string, const Prop extends string = "">(
  options: Options<ChoiceField<Option>, Prop>,
): ChoiceField<Option, NoInfer<Prop>> {
  return { ...options, kind: "choice", prop: options.prop ?? ("" as Prop) };
}

export function easing<const Prop extends string = "">(
  options: Options<EasingField, Prop>,
): EasingField<NoInfer<Prop>> {
  return { ...options, kind: "easing", prop: options.prop ?? ("" as Prop) };
}

export function items(
  options: Omit<ItemsField, "fallback" | "kind" | "prop"> & {
    readonly fallback: readonly (string | readonly [title: string, text: string])[];
  },
): ItemsField {
  return { ...options, fallback: toItems(options.fallback), kind: "items", prop: "" };
}

export function number<const Prop extends string = "">(
  options: Options<NumberField, Prop>,
): NumberField<NoInfer<Prop>> {
  return { ...options, kind: "number", prop: options.prop ?? ("" as Prop) };
}

export function pick(options: Omit<PickField, "kind" | "prop">): PickField {
  return { ...options, kind: "pick", prop: "" };
}

export function picks(options: Omit<PicksField, "kind" | "prop">): PicksField {
  return { ...options, kind: "picks", prop: "" };
}

export function range<const Prop extends string = "">(
  options: Options<RangeField, Prop>,
): RangeField<NoInfer<Prop>> {
  return { ...options, kind: "range", prop: options.prop ?? ("" as Prop) };
}

export function text<const Prop extends string = "">(
  options: Options<TextField, Prop>,
): TextField<NoInfer<Prop>> {
  return { ...options, kind: "text", prop: options.prop ?? ("" as Prop) };
}

export function toggle<const Prop extends string = "">(
  options: Options<ToggleField, Prop>,
): ToggleField<NoInfer<Prop>> {
  return { ...options, kind: "toggle", prop: options.prop ?? ("" as Prop) };
}

/** The same setting with something about it changed, for a component that differs in it. */
export function vary<AnyField extends Field, const Prop extends string = AnyField["prop"]>(
  field: AnyField,
  changes: Partial<Omit<AnyField, "kind" | "prop">> & { readonly prop?: Prop },
): Omit<AnyField, "prop"> & { readonly prop: NoInfer<Prop> } {
  return { ...field, ...changes, prop: changes.prop ?? (field.prop as Prop) };
}

/** The value a component ends up with when the prop is left out. */
export function getStandard(field: Field): FieldValue | undefined {
  if (field.kind === "range" && field.token) {
    const [group, name] = field.token;
    return (defaultMotionTokens[group] as Readonly<Record<string, number>>)[name];
  }

  return field.standard;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

/**
 * Accepts titles, pairs of a title and a text, and items. Items keep their id, and stay the same
 * objects unless something about them was not valid.
 */
function toItems(entries: readonly unknown[], field?: ItemsField): Item[] {
  const used = new Set<number>();

  return entries.slice(0, field?.max).flatMap((entry): Item[] => {
    const [title, body, id] = isRecord(entry)
      ? [entry["title"], entry["text"], entry["id"]]
      : Array.isArray(entry)
        ? (entry as unknown[])
        : [entry];

    if (typeof title !== "string") {
      return [];
    }

    const kept = typeof id === "number" && Number.isInteger(id) && !used.has(id);
    const nextId = kept ? id : Math.max(-1, ...used) + 1;
    used.add(nextId);

    const item = {
      id: nextId,
      text: typeof body === "string" ? body.slice(0, field?.textLength) : "",
      title: title.slice(0, field?.titleLength),
    };
    const same = kept && body === item.text && title === item.title;

    return [same ? (entry as Item) : item];
  });
}

/** Turns what a link, the storage or a control holds into a value that is always valid. */
export function readField(field: Field, raw: unknown): FieldValue {
  const translate = (word: unknown) =>
    typeof word === "string" ? (field.aliases?.[word] ?? word) : word;
  const value = translate(raw);

  switch (field.kind) {
    case "choice":
      return field.options.some(([option]) => option === value) ? String(value) : field.fallback;

    case "easing":
      return easings.find((option) => option === value) ?? field.fallback;

    case "items": {
      const entries = typeof value === "string" ? parseJson(value) : value;
      const read = Array.isArray(entries) ? toItems(entries, field) : [];
      return read.length > 0 ? read : field.fallback;
    }

    case "number":
    case "range": {
      const amount = typeof value === "string" && value.trim() !== "" ? Number(value) : value;

      if (typeof amount !== "number" || !Number.isFinite(amount)) {
        return field.fallback;
      }

      const digits = field.step.toString().split(".")[1]?.length ?? 0;
      return Number(Math.min(field.max, Math.max(field.min, amount)).toFixed(digits));
    }

    case "pick": {
      const id = typeof value === "string" && value !== "" ? Number(value) : value;
      return typeof id === "number" && Number.isInteger(id) ? id : field.fallback;
    }

    case "picks": {
      const ids = typeof value === "string" ? value.split(",").filter(Boolean) : value;
      return Array.isArray(ids)
        ? [...new Set(ids.map((id: unknown) => Number(translate(id))))].filter(Number.isInteger)
        : field.fallback;
    }

    case "text":
      return typeof value === "string" ? value.slice(0, field.maxLength) : field.fallback;

    case "toggle":
      return value === true || value === "1"
        ? true
        : value === false || value === "0"
          ? false
          : field.fallback;
  }
}

/** The opposite of `readField`, for links. Items are counted there, since their ids are not in it. */
export function writeField(field: Field, value: FieldValue, settings: Settings): string {
  const indexOf = (id: number) =>
    "from" in field
      ? (settings[field.from] as readonly Item[]).findIndex((item) => item.id === id)
      : -1;

  switch (field.kind) {
    case "items":
      return JSON.stringify(
        (value as readonly Item[]).map((item) =>
          field.textLength === undefined ? item.title : [item.title, item.text],
        ),
      );
    case "pick":
      return indexOf(value as number).toString();
    case "picks":
      return (value as readonly number[]).map(indexOf).join(",");
    case "toggle":
      return value === true ? "1" : "0";
    default:
      return typeof value === "number" ? value.toString() : (value as string);
  }
}
