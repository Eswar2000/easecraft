"use client";

import { FilterGrid, MotionProvider, useMotionConfig, type FilterGridFilter } from "easecraft";
import { useId, useState, type ReactNode } from "react";

import "./filter-grid.css";

/** The capitals that have each feature. Its sign is drawn on them, so anyone can check by looking. */
const features = {
  accent: "",
  hole: "ABDOPQR",
  mirror: "AHIMOTUVWXY",
  turn: "HINOSXZ",
} as const;

const orders = [
  ["A to Z", Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ")],
  ["Most used", Array.from("ETAOINSHRDLUCMFWYPVBGKQJXZ")],
] as const;

/** Five rows of six on a phone. Wider sheets show three rows of nine. */
const places = Array.from({ length: 30 }, (_, index) => index);

type Feature = keyof typeof features;
type LetterFilter = "all" | Feature;

const has = (feature: Feature) => (letter: string) => features[feature].includes(letter);

function withSign(feature: Feature, label: string): ReactNode {
  return (
    <>
      <span aria-hidden="true" className="alphabet-sign" data-sign={feature} />
      {label}
    </>
  );
}

const filters: readonly FilterGridFilter<string, LetterFilter>[] = [
  { label: "All", matches: () => true, value: "all" },
  { label: withSign("hole", "With a hole"), matches: has("hole"), value: "hole" },
  { label: withSign("mirror", "Same in a mirror"), matches: has("mirror"), value: "mirror" },
  { label: withSign("turn", "Same upside down"), matches: has("turn"), value: "turn" },
  { label: withSign("accent", "With an accent"), matches: has("accent"), value: "accent" },
];

/** Reads the resolved setting, so it is right for the system preference as well as the switch. */
function LeavingNote() {
  return useMotionConfig().reducedMotion ? (
    <>
      <dt>Reduced motion skips the steps</dt>
      <dd>Letters leave and the rest close up in the same moment, in the same order as before.</dd>
    </>
  ) : (
    <>
      <dt>One thing at a time</dt>
      <dd>
        Letters that join come in first. Those that leave keep their place until they have gone, and
        then the rest close up, in the same order as before. The count changes right away.
        <code>{'exitDuration:\u00a0"fast", duration:\u00a0"slow"'}</code>
      </dd>
    </>
  );
}

export function FilterGridDemo() {
  const [filter, setFilter] = useState<LetterFilter>("all");
  const [order, setOrder] = useState<(typeof orders)[number]>(orders[0]);
  const [reducedMotion, setReducedMotion] = useState(false);
  const orderLabelId = useId();

  return (
    <MotionProvider reducedMotion={reducedMotion ? "always" : "system"}>
      <section aria-label="Filter Grid interactive preview" className="alphabet">
        <div className="alphabet-sheet">
          <div aria-hidden="true" className="alphabet-places">
            {places.map((place) => (
              <span key={place} />
            ))}
          </div>
          <FilterGrid
            className="alphabet-parts"
            controlsClassName="alphabet-key"
            controlsLabel="Show letters"
            distance="large"
            duration="slow"
            empty="None of them has an accent."
            emptyClassName="alphabet-none"
            filters={filters}
            getKey={(letter) => letter}
            gridClassName="alphabet-letters"
            interval="tight"
            items={order[1]}
            maxDelay="normal"
            resultClassName="alphabet-count"
            resultLabel={(count) => (count === 0 ? "No letters" : `${count.toString()} letters`)}
            value={filter}
            onValueChange={setFilter}
          >
            {(letter) => (
              <span
                className="alphabet-letter"
                data-letter={letter}
                data-sign={filter !== "all" && has(filter)(letter) ? filter : undefined}
              >
                {letter}
              </span>
            )}
          </FilterGrid>
        </div>
        <div className="doc-controls">
          <div className="doc-field">
            <span id={orderLabelId}>Order</span>
            <div aria-labelledby={orderLabelId} className="doc-segmented" role="group">
              {orders.map((option) => (
                <button
                  aria-pressed={option === order}
                  key={option[0]}
                  type="button"
                  onClick={() => {
                    setOrder(option);
                  }}
                >
                  {option[0]}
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
          </div>
        </div>
        <dl className="doc-notes">
          <div>
            <LeavingNote />
          </div>
          <div>
            <dt>You can change your mind halfway</dt>
            <dd>
              Press another filter while letters are still moving. They go on from where they are,
              and the last one you pressed decides.
              <code>{`value:\u00a0"${filter}"`}</code>
            </dd>
          </div>
          <div>
            <dt>The order is yours</dt>
            <dd>
              FilterGrid never sorts. Give it the same letters in another order, and each one
              travels to its new place.
              <code>{`items:\u00a0["${order[1].slice(0, 3).join('",\u00a0"')}",\u00a0\u2026]`}</code>
            </dd>
          </div>
          <div>
            <dt>Nothing below it moves</dt>
            <dd>
              The sheet always has room for all 26, so a short answer takes up as much of the page
              as a long one. That part is your own CSS.
              <code>min-height</code>
            </dd>
          </div>
        </dl>
      </section>
    </MotionProvider>
  );
}
