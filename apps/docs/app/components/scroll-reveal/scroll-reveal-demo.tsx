"use client";

import { MotionProvider, ScrollReveal, useMotionConfig, type ScrollRevealProps } from "easecraft";
import { defaultMotionTokens } from "easecraft-tokens";
import { useId, useRef, useState, type CSSProperties } from "react";

import "./scroll-reveal.css";

const lines = [
  ["10", "Low"],
  ["25", "Middle"],
  ["40", "High"],
] as const;
const marks = [
  ["0", "At the top"],
  ["0.5", "Halfway"],
] as const;
const times = [
  ["once", "Once"],
  ["every", "Every time"],
] as const;

const distances = ["small", "medium", "large"] as const;
const pixels = defaultMotionTokens.distance;

/** They reach the line together, so only the delay decides who goes first. */
const guests = [
  { delay: 0, words: "“After you.”" },
  { delay: 500, words: "“No, after you.”" },
  { delay: 1000, words: "“I insist.”" },
] as const;

function Choice<Option extends string>({
  label,
  onChange,
  options,
  value,
}: {
  readonly label: string;
  readonly onChange: (option: Option) => void;
  readonly options: readonly (readonly [value: Option, label: string])[];
  readonly value: Option;
}) {
  const labelId = useId();
  return (
    <div className="doc-field">
      <span id={labelId}>{label}</span>
      <div aria-labelledby={labelId} className="doc-segmented" role="group">
        {options.map(([option, text]) => (
          <button
            aria-pressed={option === value}
            key={option}
            type="button"
            onClick={() => {
              onChange(option);
            }}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A reveal and its place on the page. The place shows the plan for as long as the reveal waits. */
function Part({ plan, ...reveal }: ScrollRevealProps & { readonly plan: string }) {
  return (
    <div className="entrance-place">
      <ScrollReveal {...reveal} />
      <span aria-hidden="true" className="entrance-plan">
        {plan}
      </span>
    </div>
  );
}

function Entrance({
  onReduceMotion,
  reduceMotion,
}: {
  readonly onReduceMotion: (reduce: boolean) => void;
  readonly reduceMotion: boolean;
}) {
  // The resolved setting, so the words are right for the system preference as well as the switch.
  const { reducedMotion } = useMotionConfig();
  const [line, setLine] = useState<(typeof lines)[number][0]>("25");
  const [mark, setMark] = useState<(typeof marks)[number][0]>("0.5");
  const [run, setRun] = useState(0);
  const [time, setTime] = useState<(typeof times)[number][0]>("once");
  const title = useRef<HTMLHeadingElement>(null);

  const once = time === "once";
  // When it repeats, a part never moves further than what shows of it, and that starts at nothing.
  const upTo = once || mark !== "0" ? "" : "up to ";
  const fadeAndRise = `fade and rise ${upTo}${pixels.large.toString()} px`;
  const trigger = {
    once,
    rootMargin: `0px 0px -${line}% 0px`,
    threshold: Number(mark),
  };

  return (
    <section aria-label="Scroll Reveal interactive preview" className="entrance">
      <div className="entrance-opening">
        <h2 className="entrance-title" ref={title} tabIndex={-1}>
          How to make an entrance
        </h2>
        <p>
          {reducedMotion
            ? "With reduced motion nothing waits. Every part is simply there, and there is no line to reach."
            : "Scroll down. Below the cyan line, this page is only a plan. Each part comes in when its red mark reaches the line."}
        </p>
      </div>
      <div
        className="entrance-stage"
        key={run}
        style={{ "--line": `${line}%`, "--mark": mark } as CSSProperties}
      >
        <ol className="entrance-steps">
          <li>
            <Part {...trigger} className="entrance-step" duration="slow" plan="fade" preset="fade">
              <h3>
                <span aria-hidden="true">1</span>
                <span>Wait for your cue.</span>
              </h3>
              <p>
                These words were here before anyone could see them. A screen reader could already
                read them.
                <code>{'preset:\u00a0"fade"'}</code>
              </p>
            </Part>
          </li>
          <li>
            <Part
              {...trigger}
              className="entrance-step"
              distance="large"
              duration="slow"
              plan={fadeAndRise}
            >
              <h3>
                <span aria-hidden="true">2</span>
                <span>Come a short way.</span>
              </h3>
              <p>
                Nobody has to watch you cross the whole room. {pixels.small}, {pixels.medium} or{" "}
                {pixels.large} pixels will do.
                <code>{'distance:\u00a0"small", "medium", "large"'}</code>
              </p>
            </Part>
            <div aria-hidden="true" className="entrance-row">
              {distances.map((distance) => (
                <Part
                  {...trigger}
                  className="entrance-number"
                  distance={distance}
                  duration="slow"
                  key={distance}
                  plan={`rise ${upTo}${pixels[distance].toString()} px`}
                  preset="rise"
                >
                  {pixels[distance]}
                </Part>
              ))}
            </div>
          </li>
          <li>
            <Part
              {...trigger}
              className="entrance-step"
              distance="large"
              duration="slow"
              plan={fadeAndRise}
            >
              <h3>
                <span aria-hidden="true">3</span>
                <span>Take turns.</span>
              </h3>
              <p>
                Side by side, everyone reaches the line at once. A delay decides who goes first.
                <code>{`delay:\u00a0${guests.map(({ delay }) => delay).join(", ")}`}</code>
              </p>
            </Part>
            <div className="entrance-row">
              {guests.map(({ delay, words }) => (
                <Part
                  {...trigger}
                  className="entrance-words"
                  delay={delay}
                  distance="large"
                  duration="slow"
                  key={delay}
                  plan={`after ${delay.toString()} ms`}
                >
                  {words}
                </Part>
              ))}
            </div>
          </li>
          <li>
            <Part
              {...trigger}
              className="entrance-last"
              distance="large"
              duration="slow"
              plan={fadeAndRise}
            >
              <h3>
                <span aria-hidden="true">4</span>
                <span>Stay.</span>
              </h3>
            </Part>
          </li>
        </ol>
        <span aria-hidden="true" className="entrance-line">
          <span>Enter here</span>
        </span>
      </div>
      <p className="entrance-end">
        {once
          ? "Once is enough. Whoever scrolls back wants to read, not to wait again."
          : "Or come in every time. You leave when you are out of sight, and wait for your cue again."}
        <code>{`once:\u00a0${once.toString()}`}</code>
      </p>
      <div className="doc-controls">
        <Choice label="The line" options={lines} value={line} onChange={setLine} />
        <Choice label="The mark" options={marks} value={mark} onChange={setMark} />
        <Choice label="Comes in" options={times} value={time} onChange={setTime} />
        <div className="doc-controls-end">
          <label className="doc-switch">
            <input
              checked={reduceMotion}
              type="checkbox"
              onChange={(event) => {
                onReduceMotion(event.currentTarget.checked);
              }}
            />
            <span aria-hidden="true" />
            Reduce motion
          </label>
          <button
            className="doc-button doc-button-primary"
            type="button"
            onClick={() => {
              setRun(run + 1);
              title.current?.focus({ preventScroll: true });
              title.current?.scrollIntoView({ behavior: "instant" });
            }}
          >
            Start over
          </button>
        </div>
      </div>
      <dl className="doc-notes">
        <div>
          <dt>The line is {line}% up from the bottom</dt>
          <dd>
            Nothing starts below it, so people see the whole entrance. The component does not draw a
            line. It only gives the browser this margin.
            <code>{`rootMargin:\u00a0"${trigger.rootMargin}"`}</code>
          </dd>
        </div>
        <div>
          <dt>
            {mark === "0" ? "The top edge has to reach it" : "Half of a part has to be above it"}
          </dt>
          <dd>
            Keep this low for tall parts. One that does not fit above the line can never be there as
            a whole.
            <code>{`threshold:\u00a0${mark}`}</code>
          </dd>
        </div>
        <div>
          <dt>What you skip keeps waiting</dt>
          <dd>
            Scroll as fast as you like. A part you jumped over comes in as soon as you scroll back
            up to it.
          </dd>
        </div>
        <div>
          <dt>Your CSS can see who is waiting</dt>
          <dd>
            Each part says how far it is: waiting, revealing or revealed. The plan below the line is
            drawn from that.
            <code>{'[data-easecraft-scroll-state="waiting"]'}</code>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function ScrollRevealDemo() {
  const [reduceMotion, setReduceMotion] = useState(false);
  return (
    <MotionProvider reducedMotion={reduceMotion ? "always" : "system"}>
      <Entrance reduceMotion={reduceMotion} onReduceMotion={setReduceMotion} />
    </MotionProvider>
  );
}
