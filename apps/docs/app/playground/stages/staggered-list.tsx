"use client";

import { StaggeredList } from "easecraft";
import { X } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";

import type { Item } from "../fields";
import type { StageProps } from "./stage";

const getId = ({ id }: Item) => id;

/** The even ones in order, then the odd ones backwards, so that nearly all of them move. */
const shuffle = (ids: readonly number[]) => [
  ...ids.filter((_, index) => index % 2 === 1),
  ...ids.filter((_, index) => index % 2 === 0).reverse(),
];

function List({ motion, settings }: StageProps<"staggered-list">) {
  const [gone, setGone] = useState<readonly number[]>([]);
  const [order, setOrder] = useState<readonly number[]>([]);
  const restore = useRef<HTMLButtonElement>(null);
  const isKnown = (id: number) => settings.items.some((item) => item.id === id);

  // What was removed here goes with its item, because a new one can get the same id.
  if (!gone.every(isKnown)) {
    setGone(gone.filter(isKnown));
  }

  const getPlace = ({ id }: Item) => (order.includes(id) ? order.indexOf(id) : order.length);
  const shown = settings.items
    .filter(({ id }) => !gone.includes(id))
    .sort((first, second) => getPlace(first) - getPlace(second));

  return (
    <div className="bench-list">
      <StaggeredList
        {...motion}
        aria-label="Steps of an animation"
        as="ol"
        className="bench-list-places"
        getKey={getId}
        items={shown}
        style={
          {
            "--longest": Math.max(1, ...settings.items.map(({ title }) => title.length)),
            "--places": Math.max(settings.items.length, 5),
          } as CSSProperties
        }
      >
        {({ id, title }) => (
          <>
            <span>{title}</span>
            <button
              aria-label={`Remove ${title}`}
              className="doc-button"
              type="button"
              onClick={() => {
                // Focus moves to a neighbor by itself, but the last one has none.
                if (shown.length === 1) {
                  restore.current?.focus();
                }

                setGone([...gone, id]);
              }}
            >
              <X aria-hidden="true" size={20} />
            </button>
          </>
        )}
      </StaggeredList>
      <div className="bench-stage-actions">
        <button
          className="doc-button"
          disabled={shown.length < 2}
          type="button"
          onClick={() => {
            setOrder(shuffle(shown.map(getId)));
          }}
        >
          Shuffle
        </button>
        <button
          aria-disabled={gone.length === 0}
          className="doc-button"
          ref={restore}
          type="button"
          onClick={() => {
            setGone([]);
          }}
        >
          Bring them back
        </button>
      </div>
    </div>
  );
}

export function StaggeredListStage(props: StageProps<"staggered-list">) {
  return <List {...props} key={props.take.count} />;
}
