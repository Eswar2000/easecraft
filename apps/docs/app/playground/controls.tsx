"use client";

import { AnimatedAccordion } from "easecraft";
import { Plus, RotateCcw, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { Switch } from "../design-system/switch";
import type { Definition, Group } from "./definitions/definition";
import { ease, easings } from "./easing";
import {
  getStandard,
  type ChoiceField,
  type EasingField,
  type Field,
  type FieldMap,
  type FieldValue,
  type Item,
  type ItemsField,
  type NumberField,
  type PicksField,
  type RangeField,
  type Settings,
} from "./fields";

/** `later` is for changes that come in quick succession, such as from typing or dragging. */
export type ChangeSetting = (name: string, value: FieldValue, later?: boolean) => void;

interface ControlProps<AnyField extends Field, Value extends FieldValue> {
  readonly describedBy: string | undefined;
  readonly field: AnyField;
  readonly labelId: string;
  readonly onChange: (value: Value, later?: boolean) => void;
  readonly value: Value;
}

/** A row of options that stand side by side. */
export function Segmented({
  labelledBy,
  onChange,
  options,
  value,
  ...props
}: {
  readonly "aria-describedby"?: string | undefined;
  readonly "aria-label"?: string;
  readonly labelledBy?: string;
  readonly onChange: (value: string) => void;
  readonly options: readonly (readonly [value: string, label: ReactNode])[];
  readonly value: string;
}) {
  return (
    <div {...props} aria-labelledby={labelledBy} className="doc-segmented" role="group">
      {options.map(([option, label]) => (
        <button
          aria-pressed={option === value}
          key={option}
          type="button"
          onClick={() => {
            onChange(option);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function ChoiceControl({
  describedBy,
  field,
  labelId,
  onChange,
  value,
}: ControlProps<ChoiceField, string>) {
  return field.menu ? (
    <select
      aria-describedby={describedBy}
      aria-labelledby={labelId}
      className="bench-input"
      value={value}
      onChange={(event) => {
        onChange(event.currentTarget.value);
      }}
    >
      {field.options.map(([option, label]) => (
        <option key={option} value={option}>
          {label}
        </option>
      ))}
    </select>
  ) : (
    <Segmented
      aria-describedby={describedBy}
      labelledBy={labelId}
      options={field.options}
      value={value}
      onChange={onChange}
    />
  );
}

/** The course of an easing in a square of its own, with room for those that overshoot. */
const curve = (easing: string) =>
  Array.from({ length: 25 }, (_, index) => {
    const time = index / 24;
    return `${index === 0 ? "M" : "L"}${(time * 32).toFixed(1)} ${(22 - ease(easing, time) * 18).toFixed(1)}`;
  }).join("");

function EasingControl({
  describedBy,
  labelId,
  onChange,
  value,
}: ControlProps<EasingField, string>) {
  return (
    <div
      aria-describedby={describedBy}
      aria-labelledby={labelId}
      className="bench-easings"
      role="group"
    >
      {easings.map((easing) => (
        <button
          aria-pressed={easing === value}
          key={easing}
          type="button"
          onClick={() => {
            onChange(easing);
          }}
        >
          <svg aria-hidden="true" viewBox="-1 -1 34 26">
            <path d={curve(easing)} />
          </svg>
          {easing}
        </button>
      ))}
    </div>
  );
}

/** Holds what is being typed until it is a number that fits, so that typing is never corrected. */
function NumberInput({
  field,
  onChange,
  scale = 1,
  value,
  ...props
}: {
  readonly "aria-describedby": string | undefined;
  readonly "aria-labelledby": string;
  readonly className: string;
  readonly field: NumberField | RangeField;
  readonly onChange: (value: number) => void;
  readonly scale?: number;
  readonly value: number;
}) {
  const [draft, setDraft] = useState<string>();

  return (
    <input
      {...props}
      max={field.max / scale}
      min={field.min / scale}
      step={field.step / scale}
      type="number"
      value={draft ?? value / scale}
      onBlur={(event) => {
        const amount = event.currentTarget.valueAsNumber * scale;
        setDraft(undefined);

        if (Number.isFinite(amount) && amount !== value) {
          onChange(amount);
        }
      }}
      onChange={(event) => {
        const amount = event.currentTarget.valueAsNumber * scale;
        setDraft(event.currentTarget.value);

        if (amount >= field.min && amount <= field.max) {
          onChange(amount);
        }
      }}
    />
  );
}

function RangeControl({
  describedBy,
  field,
  labelId,
  onChange,
  value,
}: ControlProps<RangeField, number>) {
  const unitId = useId();
  const scale = field.scale ?? 1;
  const standard = getStandard(field);
  const place = (amount: number) => (amount - field.min) / (field.max - field.min);

  return (
    <div className="bench-range">
      <input
        aria-describedby={describedBy}
        aria-labelledby={labelId}
        aria-valuetext={`${(value / scale).toString()} ${field.unit}`.trim()}
        data-standard={typeof standard === "number" || undefined}
        max={field.max}
        min={field.min}
        step={field.step}
        style={
          {
            "--at": place(value),
            "--standard": typeof standard === "number" ? place(standard) : 0,
          } as CSSProperties
        }
        type="range"
        value={value}
        onChange={(event) => {
          onChange(event.currentTarget.valueAsNumber, true);
        }}
      />
      <span className="bench-amount">
        <NumberInput
          aria-describedby={field.unit === "" ? undefined : unitId}
          aria-labelledby={labelId}
          className="bench-input"
          field={field}
          scale={scale}
          value={value}
          onChange={(amount) => {
            onChange(amount, true);
          }}
        />
        <span id={unitId}>{field.unit}</span>
      </span>
    </div>
  );
}

function PicksControl({
  describedBy,
  items,
  labelId,
  onChange,
  value,
}: ControlProps<PicksField, readonly number[]> & { readonly items: readonly Item[] }) {
  return (
    <div
      aria-describedby={describedBy}
      aria-labelledby={labelId}
      className="bench-picks"
      role="group"
    >
      {items.map(({ id, title }) => (
        <label key={id}>
          <input
            checked={value.includes(id)}
            type="checkbox"
            onChange={(event) => {
              // The newest comes first, because that is the one that stays when only one may.
              onChange(
                event.currentTarget.checked
                  ? [id, ...value]
                  : value.filter((picked) => picked !== id),
              );
            }}
          />
          <span>{title}</span>
        </label>
      ))}
    </div>
  );
}

function ItemsControl({
  describedBy,
  field,
  labelId,
  onChange,
  value,
}: ControlProps<ItemsField, readonly Item[]>) {
  const list = useRef<HTMLOListElement>(null);
  const added = useRef(false);
  const { length } = value;

  // A new item is there to be written, so the focus goes to it.
  useEffect(() => {
    if (added.current) {
      const title = list.current?.querySelector<HTMLInputElement>("li:last-child input");

      added.current = false;
      title?.focus();
      title?.select();
    }
  }, [length]);

  const edit = (edited: Item, changes: Partial<Item>) => {
    onChange(
      value.map((item) => (item === edited ? { ...item, ...changes } : item)),
      true,
    );
  };

  return (
    <div
      aria-describedby={describedBy}
      aria-labelledby={labelId}
      className="bench-items"
      role="group"
    >
      <ol ref={list}>
        {value.map((item, index) => {
          const name = `${field.noun} ${(index + 1).toString()}`;

          return (
            <li key={item.id}>
              <input
                aria-label={`Title of ${name}`}
                className="bench-input"
                maxLength={field.titleLength}
                type="text"
                value={item.title}
                onChange={(event) => {
                  edit(item, { title: event.currentTarget.value });
                }}
              />
              <button
                aria-label={`Remove ${name}`}
                className="bench-icon-button"
                disabled={length === 1}
                type="button"
                onClick={() => {
                  list.current
                    ?.querySelectorAll<HTMLInputElement>("li > input")
                    [index === 0 ? 1 : index - 1]?.focus();
                  onChange(value.filter((other) => other !== item));
                }}
              >
                <X aria-hidden="true" size={18} />
              </button>
              {field.textLength !== undefined && (
                <textarea
                  aria-label={`Text of ${name}`}
                  className="bench-input"
                  maxLength={field.textLength}
                  rows={2}
                  value={item.text}
                  onChange={(event) => {
                    edit(item, { text: event.currentTarget.value });
                  }}
                />
              )}
            </li>
          );
        })}
      </ol>
      <button
        className="doc-button"
        disabled={length >= field.max}
        type="button"
        onClick={() => {
          const id = Math.max(...value.map((item) => item.id)) + 1;

          added.current = true;
          onChange([
            ...value,
            {
              id,
              text: field.textLength === undefined ? "" : "Anything you like.",
              title: `New ${field.noun}`,
            },
          ]);
        }}
      >
        <Plus aria-hidden="true" size={18} />
        Add {/^[aeiou]/u.test(field.noun) ? "an" : "a"} {field.noun}
      </button>
    </div>
  );
}

interface SettingProps {
  readonly changed: boolean;
  readonly field: Field;
  readonly name: string;
  readonly onChange: ChangeSetting;
  readonly settings: Settings;
}

/** The control that fits the kind of field. Nothing here knows which component it is for. */
function Control({
  describedBy,
  field,
  labelId,
  name,
  onChange,
  settings,
}: Omit<SettingProps, "changed"> & {
  readonly describedBy: string | undefined;
  readonly labelId: string;
}) {
  const value = settings[name];
  const shared = {
    describedBy,
    labelId,
    onChange: (next: FieldValue, later?: boolean) => {
      onChange(name, next, later);
    },
  };

  switch (field.kind) {
    case "choice":
      return <ChoiceControl {...shared} field={field} value={value as string} />;

    case "easing":
      return <EasingControl {...shared} field={field} value={value as string} />;

    case "items":
      return <ItemsControl {...shared} field={field} value={value as readonly Item[]} />;

    case "number":
      return (
        <NumberInput
          aria-describedby={describedBy}
          aria-labelledby={labelId}
          className="bench-input"
          field={field}
          value={value as number}
          onChange={(amount) => {
            shared.onChange(amount, true);
          }}
        />
      );

    case "pick":
      return (
        <select
          aria-describedby={describedBy}
          aria-labelledby={labelId}
          className="bench-input"
          value={value as number}
          onChange={(event) => {
            shared.onChange(Number(event.currentTarget.value));
          }}
        >
          {(settings[field.from] as readonly Item[]).map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      );

    case "picks":
      return (
        <PicksControl
          {...shared}
          field={field}
          items={settings[field.from] as readonly Item[]}
          value={value as readonly number[]}
        />
      );

    case "range":
      return <RangeControl {...shared} field={field} value={value as number} />;

    case "text": {
      const props = {
        "aria-describedby": describedBy,
        "aria-labelledby": labelId,
        className: "bench-input",
        maxLength: field.maxLength,
        value: value as string,
      };

      return field.rows ? (
        <textarea
          {...props}
          rows={field.rows}
          onChange={(event) => {
            shared.onChange(event.currentTarget.value, true);
          }}
        />
      ) : (
        <input
          {...props}
          type="text"
          onChange={(event) => {
            shared.onChange(event.currentTarget.value, true);
          }}
        />
      );
    }

    case "toggle":
      return <Switch checked={value === true} label={field.label} onChange={shared.onChange} />;
  }
}

function Setting({ changed, field, name, onChange, settings }: SettingProps) {
  const id = useId();
  const resetting = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const hintId = field.hint ? `${id}-hint` : undefined;
  const labelId = `${id}-label`;

  // The button that was pressed is gone by now, so the focus moves to what it has reset.
  useEffect(() => {
    if (resetting.current && !changed) {
      resetting.current = false;
      root.current
        ?.querySelector<HTMLElement>('input, select, textarea, [aria-pressed="true"]')
        ?.focus();
    }
  }, [changed]);

  return (
    <div className="bench-setting" data-changed={changed || undefined} ref={root}>
      {field.kind !== "toggle" && (
        <span className="bench-setting-label" id={labelId}>
          {field.label}
        </span>
      )}
      <Control
        describedBy={hintId}
        field={field}
        labelId={labelId}
        name={name}
        settings={settings}
        onChange={onChange}
      />
      {field.hint && (
        <p className="bench-hint" id={hintId}>
          {field.hint}
        </p>
      )}
      {changed && (
        <button
          aria-label={`Reset ${field.label.toLowerCase()}`}
          className="bench-icon-button bench-setting-reset"
          type="button"
          onClick={() => {
            resetting.current = true;
            onChange(name, field.fallback);
          }}
        >
          <RotateCcw aria-hidden="true" size={16} />
        </button>
      )}
    </div>
  );
}

const getTitle = ({ title }: Group) => title;

/** The settings in their groups. One is always open, and opening another one closes it. */
export function SettingsGroups({
  changed,
  fields,
  groups,
  onChange,
  settings,
}: {
  readonly changed: ReadonlySet<string>;
  /** Those that do something at the moment. */
  readonly fields: FieldMap;
  readonly groups: Definition["groups"];
  readonly onChange: ChangeSetting;
  readonly settings: Settings;
}) {
  const root = useRef<HTMLDivElement>(null);
  const switched = useRef(false);

  // A group moves up when one above it closes. It stops where its heading is still in view, so that
  // people see it from its start.
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      const group = root.current?.querySelector<HTMLElement>(':scope > [data-state="open"]');
      const opening = group?.querySelector('[data-easecraft-state="opening"]');

      // Without motion, everything is in its place at once. Later on, people scroll as they like.
      if (group && (opening ?? switched.current)) {
        const panel = group.offsetParent;

        if (panel) {
          panel.scrollTop = Math.min(panel.scrollTop, group.offsetTop);
        }

        // On a low phone the panel does not scroll, but the page does.
        group.querySelector("h3")?.scrollIntoView({ behavior: "instant", block: "nearest" });
      }

      switched.current = false;
    });

    for (const group of root.current?.children ?? []) {
      observer.observe(group);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <AnimatedAccordion
      bodyClassName="bench-group-settings"
      className="bench-groups"
      collapsible={false}
      defaultValue={groups[0].title}
      getLabel={({ fields: names, title }) => {
        const count = names.filter((name) => changed.has(name) && fields[name]).length;

        return (
          <>
            {title} {count > 0 && <span className="bench-group-count">{count} changed</span>}
          </>
        );
      }}
      getValue={getTitle}
      itemClassName="bench-group"
      items={groups}
      ref={root}
      onValueChange={() => {
        switched.current = true;
      }}
    >
      {(group) =>
        group.fields.map((name) => {
          const field = fields[name];

          return field ? (
            <Setting
              changed={changed.has(name)}
              field={field}
              key={name}
              name={name}
              settings={settings}
              onChange={onChange}
            />
          ) : null;
        })
      }
    </AnimatedAccordion>
  );
}
