"use client";

import { MotionDialog, MotionProvider, useMotionConfig } from "easecraft";
import { useId, useRef, useState, type CSSProperties } from "react";

import "./motion-dialog.css";

/** Each one finishes the sentence on the page, and each is a good reason to stop someone. */
const reasons = [
  "what cannot wait.",
  "what cannot be undone.",
  "what they have to decide.",
] as const;

type Reason = (typeof reasons)[number];

const durations = [
  ["fast", "Fast"],
  ["normal", "Normal"],
  ["slow", "Slow"],
] as const;
const distances = [
  ["small", "Small"],
  ["medium", "Medium"],
  ["large", "Large"],
] as const;

/** Leaving is always one step quicker than arriving. */
const exits = { fast: "instant", normal: "fast", slow: "normal" } as const;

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

function Interruption({
  onReduceMotion,
  reduceMotion,
}: {
  readonly onReduceMotion: (reduce: boolean) => void;
  readonly reduceMotion: boolean;
}) {
  // The resolved setting, so the text is right for the system preference as well as the switch.
  const { reducedMotion, tokens } = useMotionConfig();
  const [dismissible, setDismissible] = useState(true);
  const [distance, setDistance] = useState<(typeof distances)[number][0]>("medium");
  const [duration, setDuration] = useState<(typeof durations)[number][0]>("normal");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason>();
  const firstFocus = useRef<HTMLButtonElement>(null);
  const [startId, endId] = [useId(), useId()];

  const exitDuration = exits[duration];
  const travel = tokens.distance[distance].toString();

  return (
    <section aria-label="Motion Dialog interactive preview" className="interruption">
      <p className="interruption-line" id={startId}>
        Only interrupt people for
      </p>
      <div className="interruption-end">
        <MotionDialog
          closeClassName="doc-button"
          closeLabel="Never mind"
          contentClassName="interruption-dialog"
          contentStyle={{ gridArea: "1 / 1", maxWidth: "none" }}
          description="The page cannot go on until you answer."
          dismissible={dismissible}
          distance={distance}
          duration={duration}
          exitDuration={exitDuration}
          initialFocusRef={firstFocus}
          open={open}
          overlayClassName="interruption-backdrop"
          positionerClassName="interruption-marks"
          positionerStyle={
            {
              "--travel": `${reducedMotion ? "0" : travel}px`,
              gridTemplateColumns: "minmax(0, 38rem)",
              placeContent: "center",
            } as CSSProperties
          }
          title="For what?"
          trigger={
            <button
              aria-labelledby={`${startId} ${endId}`}
              className="interruption-line interruption-trigger"
              id={endId}
              type="button"
            >
              {reason ?? "what?"}
            </button>
          }
          onOpenChange={setOpen}
        >
          <ul className="interruption-reasons">
            {reasons.map((option) => (
              <li key={option}>
                <button
                  ref={option === (reason ?? reasons[0]) ? firstFocus : undefined}
                  type="button"
                  onClick={() => {
                    // These still work while the dialog leaves. Only the first press is the answer.
                    if (open) {
                      setReason(option);
                      setOpen(false);
                    }
                  }}
                >
                  {option}
                </button>
              </li>
            ))}
          </ul>
        </MotionDialog>
      </div>
      <div className="doc-controls">
        <Choice label="Duration" options={durations} value={duration} onChange={setDuration} />
        <Choice label="Travel" options={distances} value={distance} onChange={setDistance} />
        <Switch
          checked={dismissible}
          label="Escape or a click outside closes it"
          onChange={setDismissible}
        />
        <div className="doc-controls-end">
          <Switch checked={reduceMotion} label="Reduce motion" onChange={onReduceMotion} />
        </div>
      </div>
      <dl className="doc-notes">
        <div>
          <dt>{reducedMotion ? "It does not move" : "It only ever moves up"}</dt>
          <dd>
            {reducedMotion
              ? "Reduced motion skips the way in and the way out. Focus, the dark page and the callbacks stay the same."
              : `It rises ${travel} px into place in ${tokens.duration[duration].toString()} ms and leaves the same way in ${tokens.duration[exitDuration].toString()}, so both are one movement with your answer in the middle. The red edge shows how far it has come, the blue edge how far it still goes. Close it early and it goes on from where it is.`}
            <code>{`distance:\u00a0"${distance}", duration:\u00a0"${duration}", exitDuration:\u00a0"${exitDuration}"`}</code>
          </dd>
        </div>
        <div>
          <dt>
            {dismissible
              ? "Escape and a click outside count as “Never mind”"
              : "Only its own buttons close it"}
          </dt>
          <dd>
            {dismissible
              ? "Turn that off when people should not leave without an answer. The close button always stays, so nobody gets stuck."
              : "Escape and clicks outside do nothing now. The close button always stays, so nobody gets stuck."}
            <code>{`dismissible:\u00a0${dismissible.toString()}, closeLabel:\u00a0"Never mind"`}</code>
          </dd>
        </div>
        <div>
          <dt>Focus starts where you want it</dt>
          <dd>
            Here that is the last answer, or the first one if there is none yet. If you do not
            choose, it is the first control inside.
            <code>{"initialFocusRef: lastAnswer"}</code>
          </dd>
        </div>
        <div>
          <dt>It never grows past the screen</dt>
          <dd>
            It keeps 16 px away from every edge, and longer content scrolls inside it. Its size and
            place are yours to set.
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function MotionDialogDemo() {
  const [reduceMotion, setReduceMotion] = useState(false);
  return (
    <MotionProvider reducedMotion={reduceMotion ? "always" : "system"}>
      <Interruption reduceMotion={reduceMotion} onReduceMotion={setReduceMotion} />
    </MotionProvider>
  );
}
