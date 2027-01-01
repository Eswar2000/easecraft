"use client";

import {
  AnimatedAccordion,
  MotionProvider,
  useMotionConfig,
  type AnimatedAccordionMode,
} from "easecraft";
import { useEffect, useId, useRef, useState } from "react";

import "./animated-accordion.css";

interface Line {
  readonly disabled?: boolean;
  readonly id: "close" | "first" | "needless" | "rest" | "room";
  readonly note: readonly string[];
  readonly text: string;
}

type LineId = Line["id"];

/** Closed, they read as one piece of advice. What each one means is kept between them. */
const lines: readonly Line[] = [
  {
    id: "first",
    note: [
      "The closed lines are what everyone reads, so each one should make sense by itself. “More details” gives nobody a reason to open it.",
    ],
    text: "Say the main thing first",
  },
  {
    id: "rest",
    note: ["Here it is, one press away."],
    text: "Keep the rest between the lines",
  },
  { disabled: true, id: "needless", note: [], text: "Leave out what nobody needs" },
  {
    id: "room",
    note: [
      "This panel was measured before it moved, and then opened to exactly that height. You never set one, so the text can be any length. It still fits when the window gets narrower or the reader makes the type larger.",
      "Every line below moved down by the same amount. A long panel takes no more time than a short one, so it travels faster.",
    ],
    text: "Make room when someone asks",
  },
  {
    id: "close",
    note: [
      "Closing is quicker, because nobody is waiting to read what leaves. As soon as it starts, the panel is out of reach of the keyboard and screen readers. If the focus was inside, it goes back to the line. Try it with this button.",
    ],
    text: "Close up when they move on",
  },
];

const openable = lines.filter(({ disabled }) => !disabled).map(({ id }) => id);

const modes = [
  ["single", "One"],
  ["multiple", "Any number"],
] as const;
const durations = [
  ["fast", "Fast"],
  ["normal", "Normal"],
  ["slow", "Slow"],
] as const;

type Duration = (typeof durations)[number][0];

/** Closing is always one step quicker than opening. */
const exits = { fast: "instant", normal: "fast", slow: "normal" } as const;

/** Reads the panel while the component moves it, so the number is measured and not animated. */
function Height() {
  const output = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const number = output.current;
    const panel = number?.closest("[data-easecraft-accordion-content]");
    if (!number || !panel) {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      number.textContent = `${Math.round(panel.getBoundingClientRect().height).toString()} px`;
    });
    observer.observe(panel);
    return () => {
      observer.disconnect();
    };
  }, []);

  return <span aria-hidden="true" className="statement-height" ref={output} />;
}

/** Uses the resolved setting, so it is right for the system preference as well as the switch. */
function Timing({ duration }: { readonly duration: Duration }) {
  const { reducedMotion, tokens } = useMotionConfig();
  const exit = exits[duration];

  return (
    <div>
      <dt>
        {reducedMotion
          ? "It opens and closes at once"
          : `It opens in ${tokens.duration[duration].toString()} ms and closes in ${tokens.duration[exit].toString()}`}
      </dt>
      <dd>
        {reducedMotion
          ? "Reduced motion skips the movement. What is open and where the focus goes stay the same."
          : "Opening starts fast and slows to a stop. Closing starts slowly and speeds up. Press a line again before it has finished and it turns around where it is."}
        <code>{`duration:\u00a0"${duration}", exitDuration:\u00a0"${exit}"`}</code>
      </dd>
    </div>
  );
}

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

function Switch({
  checked,
  label,
  onChange,
}: {
  readonly checked: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <label className="doc-switch">
      <input
        checked={checked}
        type="checkbox"
        onChange={(event) => {
          onChange(event.currentTarget.checked);
        }}
      />
      <span aria-hidden="true" />
      {label}
    </label>
  );
}

export function AnimatedAccordionDemo() {
  const [collapsible, setCollapsible] = useState(true);
  const [duration, setDuration] = useState<Duration>("normal");
  const [mode, setMode] = useState<AnimatedAccordionMode>("single");
  const [open, setOpen] = useState<readonly LineId[]>(["first"]);
  const [reducedMotion, setReducedMotion] = useState(false);

  const allOpen = openable.every((id) => open.includes(id));
  const shared = {
    "aria-label": "Advice on using an accordion",
    bodyClassName: "statement-note",
    children: ({ id, note }: Line) => (
      <>
        {note.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {id === "close" && (
          <button
            className="doc-button"
            disabled={!collapsible}
            type="button"
            onClick={() => {
              setOpen(open.filter((other) => other !== id));
            }}
          >
            Close this line
          </button>
        )}
        <Height />
      </>
    ),
    className: "statement-lines",
    contentClassName: "statement-gap",
    duration,
    exitDuration: exits[duration],
    getLabel: ({ text }: Line) => <span className="statement-text">{text}</span>,
    getValue: ({ id }: Line) => id,
    headerClassName: "statement-heading",
    headingLevel: 2,
    isDisabled: ({ disabled }: Line) => disabled ?? false,
    itemClassName: "statement-item",
    items: lines,
    triggerClassName: "statement-line",
  } as const;

  return (
    <MotionProvider reducedMotion={reducedMotion ? "always" : "system"}>
      <section aria-label="Animated Accordion interactive preview" className="statement">
        <div className="doc-controls">
          <Choice label="Duration" options={durations} value={duration} onChange={setDuration} />
          <Choice
            label="Keeps open"
            options={modes}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setCollapsible(true);
              if (next === "single") {
                setOpen(open.slice(-1));
              }
            }}
          />
          {mode === "single" ? (
            <Switch
              checked={!collapsible}
              label="One always stays open"
              onChange={(keepsOne) => {
                setCollapsible(!keepsOne);
                if (keepsOne && open.length === 0) {
                  setOpen(openable.slice(0, 1));
                }
              }}
            />
          ) : (
            <button
              className="doc-button"
              type="button"
              onClick={() => {
                setOpen(allOpen ? [] : openable);
              }}
            >
              {allOpen ? "Close all" : "Open all"}
            </button>
          )}
          <div className="doc-controls-end">
            <Switch checked={reducedMotion} label="Reduce motion" onChange={setReducedMotion} />
          </div>
        </div>
        {mode === "single" ? (
          <AnimatedAccordion<Line, LineId>
            {...shared}
            collapsible={collapsible}
            value={open[0]}
            onValueChange={(id) => {
              setOpen(id ? [id] : []);
            }}
          />
        ) : (
          <AnimatedAccordion<Line, LineId>
            {...shared}
            mode="multiple"
            value={open}
            onValueChange={setOpen}
          />
        )}
        <dl className="doc-notes">
          <div>
            <dt>The cyan line is as tall as the panel</dt>
            <dd>
              It starts at the red mark, where the next line was. Everything below has moved down by
              that many pixels. The number is read from the panel, so it runs while the panel moves.
            </dd>
          </div>
          <Timing duration={duration} />
          <div>
            <dt>
              {mode === "multiple"
                ? "Each line opens and closes by itself"
                : collapsible
                  ? "Opening a line closes the one before it"
                  : "The open line can only be replaced by another"}
            </dt>
            <dd>
              {mode === "multiple"
                ? "Any number can be open, which helps when people want to compare them."
                : "The two move side by side, and the one that closes is done first. A line below both of them travels only the difference."}
              <code>
                {mode === "multiple"
                  ? 'mode:\u00a0"multiple"'
                  : `mode:\u00a0"single", collapsible:\u00a0${collapsible.toString()}`}
              </code>
            </dd>
          </div>
          <div>
            <dt>Up and Down move from line to line</dt>
            <dd>
              Home and End go to the first and the last. They all skip the crossed-out line, which
              is disabled. Enter or Space opens and closes.
              <code>{"isDisabled: (line) => line.disabled"}</code>
            </dd>
          </div>
        </dl>
      </section>
    </MotionProvider>
  );
}
