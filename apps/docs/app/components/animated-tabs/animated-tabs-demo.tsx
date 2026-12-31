"use client";

import {
  AnimatedTabs,
  MotionProvider,
  useMotionConfig,
  type AnimatedTabsActivationMode,
  type AnimatedTabsOrientation,
} from "easecraft";
import { useId, useRef, useState } from "react";

import "./animated-tabs.css";

interface View {
  readonly disabled?: boolean;
  readonly id: "brief" | "edits" | "pictures" | "plan" | "proof";
  readonly label: string;
}

/** One story, from the request for it to the printed page. */
const views: readonly [View, ...View[]] = [
  { id: "brief", label: "Brief" },
  { id: "edits", label: "Edits" },
  { disabled: true, id: "pictures", label: "Pictures" },
  { id: "plan", label: "Page plan" },
  { id: "proof", label: "Proof" },
];

/** The draft with the editor's marks. Without the cuts it is the finished text. */
const copy: readonly (readonly ["add" | "cut" | "keep", string])[] = [
  ["cut", "When you open"],
  ["add", "Open"],
  ["keep", " a tab"],
  ["cut", ", there are actually"],
  ["keep", " "],
  ["add", "and"],
  ["keep", " two things "],
  ["cut", "that"],
  ["keep", " move. A "],
  ["cut", "little"],
  ["keep", " marker slides "],
  ["cut", "over"],
  ["keep", " to the name "],
  ["cut", "that"],
  ["keep", " you chose. The page "],
  ["cut", "then"],
  [
    "keep",
    " follows, from the right on the way forward and from the left on the way back. Together",
  ],
  ["cut", ","],
  ["keep", " they "],
  ["cut", "help to"],
  ["keep", " answer a question "],
  ["cut", "that"],
  ["keep", " you never had to ask."],
];

const without = (mark: "add" | "cut") =>
  copy
    .filter(([kind]) => kind !== mark)
    .map(([, text]) => text)
    .join("")
    .replace(/ +/gu, " ");
const draft = without("add");
const story = without("cut");
const countWords = (text: string) => text.split(" ").length.toString();

const headline = "Where was I?";
const activationModes = ["automatic", "manual"] as const;
const durations = ["fast", "normal", "slow"] as const;
const orientations = ["horizontal", "vertical"] as const;

function Brief() {
  return (
    <div className="desk-page">
      <p className="desk-question">
        Everyone has seen the marker slide when they change tabs. Nobody can say what it is for.
        Tell them.
      </p>
      <dl className="desk-facts">
        <div>
          <dt>Reader</dt>
          <dd>Anyone with a browser</dd>
        </div>
        <div>
          <dt>Length</dt>
          <dd>45 words</dd>
        </div>
        <div>
          <dt>Pictures</dt>
          <dd>None</dd>
        </div>
      </dl>
    </div>
  );
}

function Edits() {
  return (
    <div className="desk-page desk-edits">
      <div className="desk-draft">
        <p className="desk-title">
          <del>Animated tab indicators and why they matter</del> <ins>{headline}</ins>
        </p>
        <p className="desk-copy">
          {copy.map(([kind, text], index) => {
            const Mark = kind === "cut" ? "del" : kind === "add" ? "ins" : "span";
            return <Mark key={index}>{text}</Mark>;
          })}
        </p>
      </div>
      <p className="desk-remark">
        {countWords(draft)} words in, {countWords(story)} out. Cut whatever a reader would not miss.
      </p>
    </div>
  );
}

/** The plan is the proof with its frames drawn and its text not yet poured in. */
function Page({ planned }: { readonly planned: boolean }) {
  return (
    <div className={planned ? "desk-page desk-plan" : "desk-page"}>
      <div className="desk-headline">
        <p>{headline}</p>
        {planned && <span>Headline</span>}
      </div>
      <div className="desk-story">
        <p>{story}</p>
        {planned && <span>Text, {countWords(story)} words</span>}
      </div>
    </div>
  );
}

function renderView({ id }: View) {
  return id === "brief" ? <Brief /> : id === "edits" ? <Edits /> : <Page planned={id === "plan"} />;
}

/** Reads the resolved setting, so it is right for the system preference as well as the switch. */
function Summary({ from, to }: { readonly from: View | undefined; readonly to: View }) {
  const { reducedMotion } = useMotionConfig();
  if (!from) {
    return `${to.label} is open`;
  }
  return `${from.label} to ${to.label}, ${
    reducedMotion
      ? "at once"
      : `from the ${views.indexOf(to) > views.indexOf(from) ? "right" : "left"}`
  }`;
}

function Choice<Option extends string>({
  label,
  onChange,
  options,
  value,
}: {
  readonly label: string;
  readonly onChange: (option: Option) => void;
  readonly options: readonly Option[];
  readonly value: Option;
}) {
  const labelId = useId();
  return (
    <div className="doc-field">
      <span id={labelId}>{label}</span>
      <div aria-labelledby={labelId} className="doc-segmented" role="group">
        {options.map((option) => (
          <button
            aria-pressed={option === value}
            key={option}
            type="button"
            onClick={() => {
              onChange(option);
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AnimatedTabsDemo() {
  const [activationMode, setActivationMode] = useState<AnimatedTabsActivationMode>("automatic");
  const [duration, setDuration] = useState<(typeof durations)[number]>("normal");
  const [orientation, setOrientation] = useState<AnimatedTabsOrientation>("horizontal");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [{ from, to }, setMove] = useState<{ readonly from?: View; readonly to: View }>({
    to: views[0],
  });
  const tabs = useRef<HTMLDivElement>(null);

  // Presses the real tab. Setting the value from here would leave the strip's tab stop on the old one.
  const step = (by: -1 | 1) => {
    const enabled = [
      ...(tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:enabled') ?? []),
    ];
    const current = enabled.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    enabled.at((current + by) % enabled.length)?.click();
  };

  return (
    <MotionProvider reducedMotion={reducedMotion ? "always" : "system"}>
      <section aria-label="Animated Tabs interactive preview" className="desk">
        <AnimatedTabs
          activationMode={activationMode}
          aria-label="The story, from brief to proof"
          className="desk-tabs"
          distance="large"
          duration={duration}
          getLabel={(view) => (
            <>
              <span className="desk-label">{view.label}</span>
              {view === from && <span className="desk-from" />}
            </>
          )}
          getValue={(view) => view.id}
          isDisabled={(view) => view.disabled ?? false}
          items={views}
          orientation={orientation}
          ref={tabs}
          value={to.id}
          onValueChange={(id) => {
            setMove({ from: to, to: views.find((view) => view.id === id) ?? to });
          }}
        >
          {renderView}
        </AnimatedTabs>
        <div className="desk-steps">
          <button
            className="doc-button"
            type="button"
            onClick={() => {
              step(-1);
            }}
          >
            Previous
          </button>
          <button
            className="doc-button doc-button-primary"
            type="button"
            onClick={() => {
              step(1);
            }}
          >
            Next
          </button>
        </div>
        <div className="doc-controls">
          <Choice label="Duration" options={durations} value={duration} onChange={setDuration} />
          <Choice
            label="Activation"
            options={activationModes}
            value={activationMode}
            onChange={setActivationMode}
          />
          <Choice
            label="Orientation"
            options={orientations}
            value={orientation}
            onChange={setOrientation}
          />
          <div className="doc-controls-end">
            <label className="doc-switch">
              <input
                checked={reducedMotion}
                type="checkbox"
                onChange={(event) => {
                  setReducedMotion(event.currentTarget.checked);
                }}
              />
              <span aria-hidden="true" />
              Reduce motion
            </label>
          </div>
        </div>
        <dl className="doc-notes">
          <div>
            <dt>
              <span role="status">
                <Summary from={from} to={to} />
              </span>
            </dt>
            <dd>
              A page comes from the right when its tab is further along and from the left when it is
              further back. The red part of the rule marks the tab you left.
              <code>{`distance:\u00a0"large", duration:\u00a0"${duration}"`}</code>
            </dd>
          </div>
          <div>
            <dt>
              {orientation === "horizontal" ? "Left and Right" : "Up and Down"}{" "}
              {activationMode === "automatic"
                ? "open each tab they reach"
                : "move the focus, Enter or Space opens the tab"}
            </dt>
            <dd>
              They wrap around at both ends and skip Pictures, which is disabled. Press faster than
              the marker can travel and it turns around where it is.
              <code>{`activationMode:\u00a0"${activationMode}", orientation:\u00a0"${orientation}"`}</code>
            </dd>
          </div>
        </dl>
      </section>
    </MotionProvider>
  );
}
