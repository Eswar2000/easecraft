"use client";

import { MotionProvider, NumberTicker, useMotionConfig } from "easecraft";
import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react";

import "./number-ticker.css";

const durations = ["fast", "normal", "slow"] as const;

/**
 * A boundary worth counting across, from `reach` below it to `reach` above. The text must change
 * length only at the boundary, because that is what lights the highlight.
 */
interface Crossing {
  readonly boundary: number;
  /** No-break spaces keep each option on one line. */
  readonly code: string;
  readonly formatOptions: Intl.NumberFormatOptions;
  readonly locale: string;
  readonly note: string;
  readonly reach: number;
  readonly title: string;
}

const crossings: readonly [Crossing, ...Crossing[]] = [
  {
    boundary: 1_000,
    code: "font-variant-numeric: tabular-nums",
    formatOptions: { maximumFractionDigits: 0 },
    locale: "en-US",
    note: "The other digits hold still because this page uses tabular figures. NumberTicker leaves that to your styles.",
    reach: 100,
    title: "Crossing 1,000 adds a digit and a separator",
  },
  {
    boundary: 0,
    code: "formatOptions: { minimumFractionDigits:\u00a01, maximumFractionDigits:\u00a01\u00a0}",
    formatOptions: { maximumFractionDigits: 1, minimumFractionDigits: 1 },
    locale: "en-US",
    note: "The decimal point stays where it is.",
    reach: 9.5,
    title: "Crossing zero drops the minus sign",
  },
  {
    boundary: 100_000,
    code: 'locale: "en-IN"',
    formatOptions: { maximumFractionDigits: 0 },
    locale: "en-IN",
    note: "Indian English groups by two digits after the first three.",
    reach: 100,
    title: "Crossing a lakh adds a second separator",
  },
  {
    boundary: 10,
    code: 'locale:\u00a0"de-DE", formatOptions: { style:\u00a0"currency", currency:\u00a0"EUR"\u00a0}',
    formatOptions: { currency: "EUR", style: "currency" },
    locale: "de-DE",
    note: "German writes a decimal comma and puts the currency last.",
    reach: 0.5,
    title: "Crossing 10 euros adds a digit",
  },
];

function formatIn({ formatOptions, locale }: Crossing, value: number) {
  return new Intl.NumberFormat(locale, formatOptions).format(value);
}

function readNumber(text: string, locale: string) {
  const decimal = (1.5).toLocaleString(locale).charAt(1);
  return Number(text.replace(new RegExp(`[^\\d${decimal}-]`, "gu"), "").replace(decimal, "."));
}

/** The number, its timing chart and the two ends. Remounting it replays the count upwards. */
function Count({
  crossing,
  duration,
  summary,
}: {
  readonly crossing: Crossing;
  readonly duration: (typeof durations)[number];
  readonly summary: RefObject<HTMLElement | null>;
}) {
  const { reducedMotion } = useMotionConfig();
  const [up, setUp] = useState(true);
  const low = crossing.boundary - crossing.reach;
  const high = crossing.boundary + crossing.reach;
  const target = up ? high : low;
  const lengths = [low, high].map((end) => formatIn(crossing, end).length);

  const output = useRef<HTMLOutputElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const ticks = useRef<HTMLSpanElement>(null);
  const painted = useRef(low);

  // NumberTicker reports only completion, so chart the text it really paints.
  useEffect(() => {
    const value = output.current?.querySelector("[data-easecraft-number-value]");
    const [marks, trail, caption] = [chart.current, ticks.current, summary.current];

    if (!value || !marks || !trail || !caption) {
      return undefined;
    }

    const place = (number: number) => `${(((number - low) / (high - low)) * 100).toString()}%`;
    const start = painted.current;

    if (start === target) {
      return undefined;
    }

    const describe = () => {
      const count = trail.childElementCount;
      caption.textContent = `${formatIn(crossing, start)} to ${formatIn(crossing, target)} in ${count.toString()} painted ${count === 1 ? "value" : "values"}`;
    };
    const record = () => {
      const number = readNumber(value.textContent, crossing.locale);
      marks.style.setProperty("--now", place(number));

      if (number !== painted.current) {
        const tick = document.createElement("i");
        tick.style.left = place(number);
        trail.append(tick);
        painted.current = number;
        describe();
      }
    };

    trail.replaceChildren();
    marks.style.setProperty("--start", place(start));
    describe();

    // Reduced motion has already replaced the text by now.
    if (reducedMotion) {
      record();
    }

    const observer = new MutationObserver(record);
    observer.observe(value, { childList: true });
    return () => {
      observer.disconnect();
    };
  }, [crossing, high, low, reducedMotion, summary, target]);

  return (
    <>
      <div
        className="ticker-register"
        style={
          {
            "--columns": Math.max(...lengths),
            "--shared-columns": Math.min(...lengths),
          } as CSSProperties
        }
      >
        <NumberTicker
          announce="polite"
          as="output"
          className="ticker-value"
          duration={duration}
          formatOptions={crossing.formatOptions}
          from={low}
          locale={crossing.locale}
          ref={output}
          value={target}
        />
      </div>
      <div aria-hidden="true" className="ticker-chart" ref={chart}>
        <span className="ticker-ticks" ref={ticks} />
        <span className="ticker-boundary" />
        <span className="ticker-start" />
        <span className="ticker-needle" />
      </div>
      <div aria-label="Count to" className="ticker-ends" role="group">
        <button
          aria-pressed={!up}
          className="doc-button"
          type="button"
          onClick={() => {
            setUp(false);
          }}
        >
          {formatIn(crossing, low)}
        </button>
        <span aria-hidden="true">{formatIn(crossing, crossing.boundary)}</span>
        <button
          aria-pressed={up}
          className="doc-button"
          type="button"
          onClick={() => {
            setUp(true);
          }}
        >
          {formatIn(crossing, high)}
        </button>
      </div>
    </>
  );
}

export function NumberTickerDemo() {
  const [crossing, setCrossing] = useState(crossings[0]);
  const [duration, setDuration] = useState<(typeof durations)[number]>("slow");
  const [reducedMotion, setReducedMotion] = useState(false);
  const summary = useRef<HTMLElement>(null);
  const crossingLabelId = useId();
  const durationLabelId = useId();

  return (
    <MotionProvider reducedMotion={reducedMotion ? "always" : "system"}>
      <section className="ticker" aria-label="Number Ticker interactive preview">
        <Count
          crossing={crossing}
          duration={duration}
          key={[crossing.boundary, duration, reducedMotion].join(":")}
          summary={summary}
        />
        <div className="doc-controls">
          <div className="doc-field">
            <span id={crossingLabelId}>Count across</span>
            <div className="doc-segmented" role="group" aria-labelledby={crossingLabelId}>
              {crossings.map((option) => (
                <button
                  key={option.boundary}
                  type="button"
                  aria-pressed={option === crossing}
                  onClick={() => {
                    setCrossing(option);
                  }}
                >
                  {formatIn(option, option.boundary)}
                </button>
              ))}
            </div>
          </div>
          <div className="doc-field">
            <span id={durationLabelId}>Duration</span>
            <div className="doc-segmented" role="group" aria-labelledby={durationLabelId}>
              {durations.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === duration}
                  onClick={() => {
                    setDuration(option);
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
                type="checkbox"
                checked={reducedMotion}
                onChange={(event) => {
                  setReducedMotion(event.currentTarget.checked);
                }}
              />
              <span aria-hidden="true" />
              Reduce motion
            </label>
            <a className="doc-link" href="/playground?v=1&component=number-ticker">
              Use your own numbers
            </a>
          </div>
        </div>
        <dl className="doc-notes">
          <div>
            <dt>{crossing.title}</dt>
            <dd>
              {crossing.note}
              <code>{crossing.code}</code>
            </dd>
          </div>
          <div>
            <dt ref={summary}>Every painted value</dt>
            <dd>
              This page draws a tick for each: close together is slow, far apart is fast. Press the
              other end while it counts and the number turns around from where it is. Final values
              are announced once; intermediate frames stay visual-only.
            </dd>
          </div>
        </dl>
      </section>
    </MotionProvider>
  );
}
