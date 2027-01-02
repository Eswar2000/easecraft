"use client";

import { NumberTicker } from "easecraft";
import { useState, type CSSProperties } from "react";

import { getNumberFormat } from "../definitions/number-ticker";
import type { StageProps } from "./stage";

/** Counts to the value, and back to where it started when asked to. */
function Count({ motion, settings }: StageProps<"number-ticker">) {
  const [back, setBack] = useState(false);
  const format = getNumberFormat(settings.decimals);
  const [start, end] = [settings.from, settings.value].map(
    (value) => settings.prefix + value.toLocaleString(settings.locale, format) + settings.suffix,
  ) as [string, string];

  return (
    <div
      className="bench-count"
      style={{ "--places": Math.max(start.length, end.length, 3) } as CSSProperties}
    >
      <NumberTicker
        {...motion}
        className="bench-count-value"
        formatOptions={format}
        value={back ? settings.from : settings.value}
      />
      <p className="bench-count-ends">
        <span>{start}</span>
        <span>{end}</span>
      </p>
      <button
        className="doc-button"
        type="button"
        onClick={() => {
          setBack(!back);
        }}
      >
        Count to {back ? end : start}
      </button>
    </div>
  );
}

export function NumberTickerStage(props: StageProps<"number-ticker">) {
  return <Count {...props} key={props.take.count} />;
}
