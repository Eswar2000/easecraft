"use client";

import { MotionProvider, Timeline, type TimelineSetup } from "easecraft";
import { useCallback, useState } from "react";

const setupTimeline: TimelineSetup = ({ timeline, tokens }) => {
  timeline
    .label("signal", 0)
    .add(
      "[data-timeline-demo='signal']",
      {
        duration: tokens.duration.normal,
        ease: tokens.easing.enter,
        opacity: [0, 1],
        scaleX: [0, 1],
      },
      "signal",
    )
    .add(
      "[data-timeline-demo='kicker']",
      {
        duration: tokens.duration.fast,
        ease: tokens.easing.enter,
        opacity: [0, 1],
        y: [tokens.distance.small, 0],
      },
      "signal+=100",
    )
    .label("message", "signal+=180")
    .add(
      "[data-timeline-demo='title']",
      {
        duration: tokens.duration.slow,
        ease: tokens.easing.enter,
        opacity: [0, 1],
        y: [tokens.distance.large, 0],
      },
      "message",
    )
    .add(
      "[data-timeline-demo='summary']",
      {
        duration: tokens.duration.normal,
        ease: tokens.easing.enter,
        opacity: [0, 1],
        y: [tokens.distance.medium, 0],
      },
      "message+=140",
    )
    .label("evidence", "message+=260")
    .add(
      "[data-timeline-demo='metric']",
      {
        duration: tokens.duration.normal,
        ease: tokens.easing.enter,
        opacity: [0, 1],
        y: [tokens.distance.medium, 0],
      },
      "evidence",
    );

  return undefined;
};

export function TimelineDemo() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [status, setStatus] = useState("Playing");
  const setup = useCallback<TimelineSetup>((context) => {
    if (!context.reducedMotion) {
      setStatus("Playing");
    }
    return setupTimeline(context);
  }, []);
  const handleComplete = useCallback(() => {
    setStatus("Complete");
  }, []);

  return (
    <MotionProvider reducedMotion={reducedMotion ? "always" : "system"}>
      <section className="timeline-demo" aria-label="Timeline interactive preview">
        <div className="timeline-demo-controls">
          <span className="timeline-demo-status" role="status" aria-live="polite">
            Sequence / {status}
          </span>
          <label className="motion-switch">
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(event) => {
                setReducedMotion(event.currentTarget.checked);
              }}
            />
            <span aria-hidden="true" />
            Reduce motion
          </label>
        </div>

        <Timeline className="timeline-demo-stage" onComplete={handleComplete} setup={setup}>
          {({ pause, play, restart, reverse, seek }) => (
            <>
              <span className="stage-label">Named sequence / 03 checkpoints</span>
              <div className="timeline-demo-sequence">
                <span
                  className="timeline-demo-signal"
                  data-timeline-demo="signal"
                  aria-hidden="true"
                />
                <p className="timeline-demo-kicker" data-timeline-demo="kicker">
                  Release orchestration
                </p>
                <h2 className="timeline-demo-title" data-timeline-demo="title">
                  Build motion as a sequence, not a pile of effects.
                </h2>
                <p className="timeline-demo-summary" data-timeline-demo="summary">
                  Labels keep intent readable while scoped cleanup keeps React in control.
                </p>
                <dl className="timeline-demo-metrics">
                  <div data-timeline-demo="metric">
                    <dt>signal</dt>
                    <dd>0 ms</dd>
                  </div>
                  <div data-timeline-demo="metric">
                    <dt>message</dt>
                    <dd>180 ms</dd>
                  </div>
                  <div data-timeline-demo="metric">
                    <dt>evidence</dt>
                    <dd>440 ms</dd>
                  </div>
                </dl>
              </div>

              <div className="timeline-demo-playback" aria-label="Timeline playback controls">
                <button
                  type="button"
                  onClick={() => {
                    setStatus("Playing");
                    play();
                  }}
                >
                  Play
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatus("Paused");
                    pause();
                  }}
                >
                  Pause
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatus("Playing");
                    restart();
                  }}
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatus("Reversing");
                    reverse();
                  }}
                >
                  Reverse
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatus("Checkpoint");
                    seek(440);
                  }}
                >
                  Seek evidence
                </button>
              </div>
            </>
          )}
        </Timeline>
      </section>
    </MotionProvider>
  );
}
