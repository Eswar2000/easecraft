"use client";

import { MotionProvider, StaggeredList, useMotionConfig } from "easecraft";
import { defaultMotionTokens } from "easecraft-tokens";
import { X } from "lucide-react";
import { useId, useMemo, useRef, useState, type CSSProperties } from "react";

import "./staggered-list.css";

/** How a cartoon is made. The order is familiar, so it is clear where a missing stage belongs. */
const stages = ["Story", "Layout", "Keys", "Tweens", "Ink", "Paint"] as const;
const origins = ["first", "last"] as const;
const intervals = ["tight", "normal", "relaxed"] as const;

type Stage = (typeof stages)[number];

/** Arrivals start this much later, so that the others have made room. */
const arrivalDelay = defaultMotionTokens.duration.fast;

const getStageKey = (stage: Stage) => stage;

function describe(group: readonly Stage[]) {
  const count = group.length.toString();
  return group.length === 1
    ? group.join()
    : group.length === stages.length
      ? `All ${count}`
      : count;
}

/** Reads the resolved setting, so it is right for the system preference as well as the switch. */
function Timing({ interval }: { readonly interval: number }) {
  return useMotionConfig().reducedMotion
    ? "Reduced motion skips the waits"
    : `Each starts ${interval.toString()} ms after the one before`;
}

export function StaggeredListDemo() {
  const [intervalName, setIntervalName] = useState<(typeof intervals)[number]>("normal");
  const [order, setOrder] = useState<readonly Stage[]>(stages);
  const [origin, setOrigin] = useState<(typeof origins)[number]>("first");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [removed, setRemoved] = useState<readonly Stage[]>([]);
  const [run, setRun] = useState(0);
  const [summary, setSummary] = useState(`${describe(stages)} entered`);
  const allButton = useRef<HTMLButtonElement>(null);
  const [showLabelId, originLabelId, intervalLabelId] = [useId(), useId(), useId()];

  const interval = defaultMotionTokens.stagger[intervalName];
  // A new array on every render would restart the motion.
  const items = useMemo(() => order.filter((stage) => !removed.includes(stage)), [order, removed]);
  const reportEntrance = (entering: readonly Stage[]) => {
    setSummary(`${describe(entering)} entered`);
  };

  return (
    <MotionProvider reducedMotion={reducedMotion ? "always" : "system"}>
      <section aria-label="Staggered List interactive preview" className="sequence">
        <div
          className="sequence-rack"
          data-origin={origin}
          data-reduced-motion={reducedMotion}
          style={{ "--interval": interval } as CSSProperties}
        >
          <div aria-hidden="true" className="sequence-lines">
            {stages.map((stage) => (
              <div key={stage}>
                <span className="sequence-wait" />
                <span className="sequence-label" />
                <span className="sequence-start">Start</span>
              </div>
            ))}
          </div>
          <StaggeredList
            aria-label="Stages of making a cartoon"
            as="ol"
            className="sequence-list"
            delay={arrivalDelay}
            distance="large"
            getKey={getStageKey}
            interval={intervalName}
            items={items}
            key={[intervalName, origin, reducedMotion, run].join(":")}
            order={origin === "first" ? "forward" : "reverse"}
          >
            {(stage) => (
              <>
                <span className="sequence-name">{stage}</span>
                <button
                  aria-label={`Remove ${stage}`}
                  className="doc-button sequence-remove"
                  type="button"
                  onClick={() => {
                    const following = items.length - 1 - items.indexOf(stage);
                    // Focus moves to a neighboring item by itself, but the last one has none.
                    if (items.length === 1) {
                      allButton.current?.focus();
                    }
                    setRemoved([...removed, stage]);
                    setSummary(
                      following > 0
                        ? `${stage} removed, then ${following.toString()} closed up`
                        : `${stage} removed`,
                    );
                  }}
                >
                  <X aria-hidden="true" size={22} />
                </button>
              </>
            )}
          </StaggeredList>
        </div>
        <div className="doc-controls">
          <div className="doc-field">
            <span id={showLabelId}>Show</span>
            <div aria-labelledby={showLabelId} className="doc-segmented" role="group">
              <button
                aria-pressed={removed.length === 0}
                ref={allButton}
                type="button"
                onClick={() => {
                  if (removed.length > 0) {
                    setRemoved([]);
                    setSummary(
                      `${describe(order.filter((stage) => removed.includes(stage)))} came back`,
                    );
                  }
                }}
              >
                All
              </button>
              <button
                aria-pressed={items.length === 0}
                type="button"
                onClick={() => {
                  if (items.length > 0) {
                    setRemoved(stages);
                    setSummary(`${describe(items)} removed`);
                  }
                }}
              >
                None
              </button>
            </div>
          </div>
          <div className="doc-field">
            <span id={originLabelId}>Starts with</span>
            <div aria-labelledby={originLabelId} className="doc-segmented" role="group">
              {origins.map((option) => (
                <button
                  aria-pressed={option === origin}
                  key={option}
                  type="button"
                  onClick={() => {
                    setOrigin(option);
                    reportEntrance(items);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className="doc-field">
            <span id={intervalLabelId}>Interval</span>
            <div aria-labelledby={intervalLabelId} className="doc-segmented" role="group">
              {intervals.map((option) => (
                <button
                  aria-pressed={option === intervalName}
                  key={option}
                  type="button"
                  onClick={() => {
                    setIntervalName(option);
                    reportEntrance(items);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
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
            <button
              className="doc-button"
              disabled={items.length < 2}
              type="button"
              onClick={() => {
                const [first, ...rest] = items;
                if (first) {
                  setOrder([...order.filter((stage) => stage !== first), first]);
                  setSummary(`${first} went last and ${rest.length.toString()} moved up`);
                }
              }}
            >
              Reorder
            </button>
            <button
              className="doc-button doc-button-primary"
              type="button"
              onClick={() => {
                setRun(run + 1);
                // An empty list has nothing to replay, so fill it.
                if (items.length === 0) {
                  setRemoved([]);
                }
                reportEntrance(items.length > 0 ? items : order);
              }}
            >
              Replay
            </button>
          </div>
        </div>
        <dl className="doc-notes">
          <div>
            <dt>
              <Timing interval={interval} />
            </dt>
            <dd>
              The cyan part of each line is its wait when they all enter. Leaving takes turns in the
              same way. Items wait only for others that enter or leave with them.
              <code>
                {`interval:\u00a0"${intervalName}", order:\u00a0"${origin === "first" ? "forward" : "reverse"}", delay:\u00a0${arrivalDelay.toString()}`}
              </code>
            </dd>
          </div>
          <div>
            <dt>
              <span role="status">{summary}</span>
            </dt>
            <dd>
              A leaving item holds its line until it has gone, and only then do the rest close up.
              Interrupt that and the motion starts over from the latest list, so nothing is left
              behind.
            </dd>
          </div>
        </dl>
      </section>
    </MotionProvider>
  );
}
