"use client";

import { ToastStack } from "easecraft";
import { useRef, useState } from "react";

import { getToastPosition, noticeAction } from "../definitions/toast-stack";
import type { StageProps } from "./stage";

/** The component measures the window. Here, the frame stands in for it. */
const withinFrame = { maxWidth: "calc(100% - 32px)" } as const;

interface Sending {
  /** The item in the settings that it shows. */
  readonly item: number;
  readonly key: string;
}

/** Every take sends all notices anew. They go through the same queue as those sent by hand. */
function Notices({ motion, settings, take }: StageProps<"toast-stack">) {
  const count = useRef(0);
  const [gone, setGone] = useState<readonly Sending[]>([]);
  const [sent, setSent] = useState<readonly Sending[]>([]);
  const isKnown = ({ item }: Sending) => settings.items.some(({ id }) => id === item);

  // What belongs to an item goes with it, because a new one can get the same id.
  if (!gone.every(isKnown)) {
    setGone(gone.filter(isKnown));
  }
  if (!sent.every(isKnown)) {
    setSent(sent.filter(isKnown));
  }

  const all = settings.items.map(({ id }): Sending => ({ item: id, key: `all-${id.toString()}` }));
  const queue = [...all, ...sent].flatMap((sending) => {
    const item = settings.items.find(({ id }) => id === sending.item);

    return item && !gone.some(({ key }) => key === sending.key)
      ? [
          {
            ...(settings.action ? { action: noticeAction } : {}),
            ...(item.text === "" ? {} : { description: item.text }),
            id: `${take.count.toString()}-${sending.key}`,
            priority: settings.priority,
            sending,
            title: item.title,
          },
        ]
      : [];
  });

  return (
    <div className="bench-notices" data-position={settings.position}>
      <p className="bench-line">You can carry on while the news comes in.</p>
      <div className="bench-stage-actions">
        <button
          className="doc-button"
          type="button"
          onClick={() => {
            const next = settings.items[count.current % settings.items.length];

            if (next) {
              setSent([...sent, { item: next.id, key: `sent-${count.current.toString()}` }]);
              count.current += 1;
            }
          }}
        >
          Send another one
        </button>
      </div>
      <ToastStack
        {...motion}
        actionClassName="doc-button"
        closeClassName="doc-button bench-notice-close"
        contentClassName="bench-notice"
        items={queue}
        viewportStyle={{ ...withinFrame, ...getToastPosition(settings.position) }}
        onDismiss={(dismissed) => {
          const notice = queue.find(({ id }) => id === dismissed);

          if (notice) {
            setGone((current) => [...current, notice.sending]);
          }
        }}
      />
    </div>
  );
}

export function ToastStackStage(props: StageProps<"toast-stack">) {
  return <Notices {...props} key={props.take.count} />;
}
