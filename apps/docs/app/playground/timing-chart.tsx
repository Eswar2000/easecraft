"use client";

import type { CSSProperties } from "react";

import { getTrackEnd, type Track } from "./definitions/definition";
import { ease } from "./easing";

const steps = [50, 100, 200, 500, 1_000, 2_000, 5_000];
/** More would run into each other. */
const mostCurves = 32;

const percent = (share: number) => `${(share * 100).toFixed(3)}%`;
const milliseconds = (time: number) => `${Math.round(time).toLocaleString("en-US")} ms`;

/** When each turn starts, in order. */
function getStarts({ start = 0, turns }: Track): number[] {
  const { count, interval } = turns ?? { count: 1, interval: 0 };
  const shown = Math.min(count, mostCurves);

  return Array.from(
    { length: shown },
    (_, index) => start + (shown > 1 ? (index * (count - 1)) / (shown - 1) : 0) * interval,
  );
}

/** How far a motion has come, drawn from left to right. One unit is a millisecond wide. */
function getCurve({ duration, easing }: Track, start: number): string {
  return Array.from({ length: 25 }, (_, index) => {
    const time = index / 24;
    return `${index === 0 ? "M" : "L"}${(start + time * duration).toFixed(1)} ${(1 - ease(easing, time)).toFixed(3)}`;
  }).join("");
}

function describe({ duration, start = 0, turns }: Track, still: boolean): string {
  if (still) {
    return "at once";
  }

  const wait = start > 0 ? `, after ${milliseconds(start)}` : "";

  if (!turns || turns.count < 2) {
    return milliseconds(duration) + wait;
  }

  const order = turns.reversed ? ", last one first" : "";
  return `${turns.count.toString()} × ${milliseconds(duration)}, ${milliseconds(turns.interval)} apart${order}${wait}`;
}

/** Every motion of the component on one scale, with the curves that it really takes. */
export function TimingChart({
  pace,
  still,
  take,
  tracks,
}: {
  /** How many times slower than it should be the stage plays. */
  readonly pace: number;
  /** Nothing moves, so everything is in its place from the start. */
  readonly still: boolean;
  readonly take: number;
  readonly tracks: readonly Track[];
}) {
  const end = Math.max(1, ...tracks.map(getTrackEnd));
  const step = steps.find((candidate) => end / candidate <= 6) ?? 10_000;
  // A whole number of steps, so that a longer motion looks longer until the scale has to change.
  const scale = Math.ceil(end / step) * step;
  const marks = Array.from({ length: scale / step + 1 }, (_, index) => index * step);

  return (
    <div className="bench-chart" style={{ "--tracks": tracks.length } as CSSProperties}>
      <ol>
        {tracks.map((track) => (
          <li key={track.label}>
            <p>
              <strong>{track.label}</strong>
              <span>{describe(track, still)}</span>
            </p>
            <div aria-hidden="true" className="bench-plot">
              <svg preserveAspectRatio="none" viewBox={`0 -0.2 ${scale.toString()} 1.2`}>
                <path
                  className="bench-plot-guides"
                  d={marks.map((mark) => `M${mark.toString()} -0.2V1`).join("")}
                />
                <path
                  d={
                    still
                      ? `M0 1V0H${scale.toString()}`
                      : getStarts(track)
                          .map((start) => getCurve(track, start))
                          .join("")
                  }
                />
              </svg>
              <i style={{ left: percent(still ? 0 : (track.start ?? 0) / scale) }} />
              {track.leads && take > 0 && !still && (
                <b
                  key={take}
                  style={{
                    animationDuration: `${Math.round(getTrackEnd(track) * pace).toString()}ms`,
                    width: percent(getTrackEnd(track) / scale),
                  }}
                />
              )}
            </div>
          </li>
        ))}
      </ol>
      <p aria-hidden="true" className="bench-chart-scale">
        {marks.map((mark) => (
          <span key={mark} style={{ left: percent(mark / scale) }}>
            {mark}
          </span>
        ))}
      </p>
    </div>
  );
}
