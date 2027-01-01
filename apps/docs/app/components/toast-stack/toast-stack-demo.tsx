"use client";

import { MotionProvider, ToastStack, useMotionConfig, type ToastStackItem } from "easecraft";
import { useId, useRef, useState, type ReactNode } from "react";

import "./toast-stack.css";

const stays = [
  ["3000", "3 s"],
  ["6000", "6 s"],
  ["12000", "12 s"],
] as const;
const limits = [
  ["1", "One"],
  ["2", "Two"],
  ["3", "Three"],
] as const;

/** Of different lengths, so the ones below move up by different amounts. */
const replies: readonly [Reply, ...Reply[]] = [
  { name: "Ann", text: "“Looks good to me.”" },
  { name: "Ben", text: "“Can we make the title shorter? It does not fit on my phone.”" },
  { name: "Cleo", text: "“Yes.”" },
  { name: "Dev", text: "“I read it twice and would not change a word.”" },
];

interface Reply {
  readonly name: string;
  readonly text: string;
}

/** A notification's own line, drawn for as long as it stays. Without a time it does not run. */
function withLine(text: string, time?: number): ReactNode {
  return (
    <>
      {text}
      <span
        aria-hidden="true"
        className="news-line"
        data-stays={time === undefined || undefined}
        style={time === undefined ? undefined : { animationDuration: `${time.toString()}ms` }}
      />
    </>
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

function News({
  onReduceMotion,
  reduceMotion,
}: {
  readonly onReduceMotion: (reduce: boolean) => void;
  readonly reduceMotion: boolean;
}) {
  // The resolved setting, so the lines stand still for the system preference as well as the switch.
  const { reducedMotion } = useMotionConfig();
  const [items, setItems] = useState<readonly ToastStackItem[]>([]);
  const [lastCall, setLastCall] = useState("onDismiss(id, reason)");
  const [limit, setLimit] = useState<(typeof limits)[number][0]>("3");
  const [paused, setPaused] = useState(false);
  const [stay, setStay] = useState<(typeof stays)[number][0]>("6000");
  const counts = useRef({ connection: 0, page: 0, reply: 0 });

  const offline = items.find(({ priority }) => priority === "assertive");
  const waiting = items.length - Number(limit);

  function send(item: ToastStackItem, replaced?: ToastStackItem) {
    setItems((current) => [...current.filter((other) => other !== replaced), item]);
    // A pause is not reported as over when the last one leaves during it.
    if (items.length === 0) {
      setPaused(false);
    }
  }

  function save() {
    const page = (counts.current.page += 1).toString();
    send({
      description: withLine("Your changes are safe.", Number(stay)),
      duration: Number(stay),
      id: `page-${page}`,
      title: `Page ${page} saved`,
    });
  }

  function getReply() {
    const { name, text } = replies[counts.current.reply % replies.length] ?? replies[0];
    counts.current.reply += 1;
    send({
      action: { altText: `Open the conversation with ${name}`, label: "Reply" },
      description: withLine(text, Number(stay)),
      duration: Number(stay),
      id: `reply-${counts.current.reply.toString()}`,
      title: `${name} replied`,
    });
  }

  function changeConnection() {
    counts.current.connection += 1;
    const id = `connection-${counts.current.connection.toString()}`;
    if (offline) {
      send(
        {
          description: withLine("Everything is up to date.", Number(stay)),
          duration: Number(stay),
          id,
          title: "You are back online",
        },
        offline,
      );
    } else {
      send({
        description: withLine("Stays until you close it or go online."),
        duration: Infinity,
        id,
        priority: "assertive",
        title: "You are offline",
      });
    }
  }

  return (
    <section
      aria-label="Toast Stack interactive preview"
      className="news"
      data-paused={paused}
      data-still={reducedMotion}
    >
      <div className="news-stage">
        <div>
          <p className="news-statement">No news is good news.</p>
          <div className="news-actions">
            <button className="doc-button doc-button-primary" type="button" onClick={save}>
              Save
            </button>
            <button className="doc-button" type="button" onClick={getReply}>
              Get a reply
            </button>
            <button className="doc-button" type="button" onClick={changeConnection}>
              {offline ? "Go online" : "Go offline"}
            </button>
          </div>
        </div>
        <div className="news-stack">
          {items.length === 0 && (
            <div className="news-item news-empty">
              <p>Nothing new</p>
              <p>Press a button and the news turns up here.</p>
            </div>
          )}
          <ToastStack
            actionClassName="doc-button"
            closeClassName="news-close"
            closeLabel="Close"
            contentClassName="news-item"
            contentStyle={{ border: 0, gap: 0 }}
            distance="large"
            items={items}
            limit={Number(limit)}
            // A finger on the stack can still scroll the page. Only sideways is a swipe.
            toastStyle={{ touchAction: "pan-y" }}
            viewportClassName="news-viewport"
            viewportStyle={{
              gap: 0,
              maxWidth: "none",
              position: "static",
              width: "auto",
            }}
            onDismiss={(id, reason) => {
              setLastCall(`onDismiss("${id}", "${reason}")`);
              setItems((current) => current.filter((item) => item.id !== id));
            }}
            onPauseChange={(_, isPaused) => {
              setPaused(isPaused);
            }}
          />
          {waiting > 0 && <p className="news-waiting">{waiting} more waiting</p>}
        </div>
      </div>
      <div className="doc-controls">
        <Choice label="Stays for" options={stays} value={stay} onChange={setStay} />
        <Choice label="Shows at most" options={limits} value={limit} onChange={setLimit} />
        <div className="doc-controls-end">
          <label className="doc-switch">
            <input
              checked={reduceMotion}
              type="checkbox"
              onChange={(event) => {
                onReduceMotion(event.currentTarget.checked);
              }}
            />
            <span aria-hidden="true" />
            Reduce motion
          </label>
          <button
            className="doc-button"
            type="button"
            onClick={() => {
              setItems([]);
            }}
          >
            Clear all
          </button>
        </div>
      </div>
      <dl className="doc-notes">
        <div>
          <dt>New ones join at the bottom</dt>
          <dd>
            They come in from the right. When one leaves, those below it move up, and the next one
            waiting takes the free place. Its time starts only then.
            <code>{`limit:\u00a0${limit}`}</code>
          </dd>
        </div>
        <div>
          <dt>Each stays for {(Number(stay) / 1000).toString()} seconds</dt>
          <dd>
            {reducedMotion ? "" : "The cyan line is the time it has left. "}
            Point at the stack, or move the focus into it, and the time stops for all of them until
            you leave.
            <code>{`duration:\u00a0${stay}`}</code>
          </dd>
        </div>
        <div>
          <dt>You are told how each one left</dt>
          <dd>
            Its time ran out, or someone used the close button, its action, Escape or a swipe to the
            right. Take it out of your list when that happens.
            <code>{lastCall}</code>
          </dd>
        </div>
        <div>
          <dt>Only the urgent one cuts in</dt>
          <dd>
            A screen reader finishes its sentence before it reads the others. None of them ever
            takes the focus. Press F8 to go to them.
            <code>{'priority:\u00a0"assertive", duration:\u00a0Infinity'}</code>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function ToastStackDemo() {
  const [reduceMotion, setReduceMotion] = useState(false);
  return (
    <MotionProvider reducedMotion={reduceMotion ? "always" : "system"}>
      <News reduceMotion={reduceMotion} onReduceMotion={setReduceMotion} />
    </MotionProvider>
  );
}
