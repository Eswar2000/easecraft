"use client";

import {
  AnimatedAccordion,
  AnimatedTabs,
  FilterGrid,
  MotionDialog,
  NumberTicker,
  ScrollReveal,
  StaggeredList,
  TextReveal,
  ToastStack,
  useReducedMotion,
  type AnimatedAccordionMode,
  type FilterGridFilter,
  type StaggerInterval,
  type StaggerOrder,
  type TextRevealSplit,
  type ToastStackItem,
} from "easecraft";
import type { ComponentSlug } from "easecraft-registry";
import { defaultMotionTokens } from "easecraft-tokens";
import { X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";

/*
 * One specimen per component. Each says in words what it is doing, so its behavior is clear without
 * its documentation. Its controls are props the component really has, and "More settings" takes
 * their values along to the playground.
 */

function Controls({
  action,
  children,
  component,
  settings,
}: {
  readonly action?: ReactNode;
  readonly children: ReactNode;
  readonly component: ComponentSlug;
  readonly settings: Readonly<Record<string, string>>;
}) {
  const query = new URLSearchParams({ v: "1", component, ...settings }).toString();

  return (
    <div className="doc-controls">
      {children}
      <div className="doc-controls-end">
        {action}
        <a className="doc-link" href={`/playground?${query}`}>
          More settings
        </a>
      </div>
    </div>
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

export function Switch({
  checked,
  disabled = false,
  label,
  onChange,
}: {
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <label className="doc-switch">
      <input
        checked={checked}
        disabled={disabled}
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

const splits = [
  ["lines", "Line"],
  ["words", "Word"],
  ["characters", "Letter"],
] as const satisfies readonly (readonly [TextRevealSplit, string])[];

function TextRevealSpecimen() {
  const [run, setRun] = useState(0);
  const [split, setSplit] = useState<TextRevealSplit>("words");
  // This is the specimen the server sends. It waits to play until someone sees it or asks for it.
  const [seen, setSeen] = useState(typeof IntersectionObserver === "undefined");
  const stage = useRef<HTMLDivElement>(null);
  const stagger = split === "characters" ? "tight" : "normal";
  const unit = splits.find(([option]) => option === split)?.[1].toLowerCase() ?? "";
  const text = `This sentence arrives one ${unit} at a time.`;

  useEffect(() => {
    if (seen || !stage.current) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(stage.current);
    return () => {
      observer.disconnect();
    };
  }, [seen]);

  return (
    <>
      <div className="specimen sentence doc-stage" ref={stage}>
        {seen ? (
          <TextReveal
            as="p"
            className="doc-display"
            duration="slow"
            key={run}
            split={split}
            stagger={stagger}
          >
            {text}
          </TextReveal>
        ) : (
          <p className="doc-display">{text}</p>
        )}
      </div>
      <Controls
        action={
          <button
            className="doc-button doc-button-primary"
            type="button"
            onClick={() => {
              setSeen(true);
              setRun(run + 1);
            }}
          >
            Replay
          </button>
        }
        component="text-reveal"
        settings={{
          duration: defaultMotionTokens.duration.slow.toString(),
          split,
          stagger: defaultMotionTokens.stagger[stagger].toString(),
        }}
      >
        <Choice
          label="One at a time"
          options={splits}
          value={split}
          onChange={(next) => {
            setSeen(true);
            setSplit(next);
          }}
        />
      </Controls>
    </>
  );
}

const revealLines = [
  "This waited until you got here.",
  "So did this.",
  "And this was the last one.",
] as const;

function ScrollRevealSpecimen() {
  const reducedMotion = useReducedMotion();
  const [pane, setPane] = useState<HTMLDivElement | null>(null);
  const [repeats, setRepeats] = useState<"always" | "once">("once");
  const [run, setRun] = useState(0);

  /** Brings the next line to the middle. */
  const scrollOn = () => {
    if (!pane) {
      return;
    }
    const tops = [...pane.querySelectorAll("p")].map(
      ({ offsetHeight, offsetTop }) => offsetTop + (offsetHeight - pane.clientHeight) / 2,
    );
    pane.scrollTo({
      behavior: reducedMotion ? "instant" : "smooth",
      top: tops.find((top) => top > pane.scrollTop + 1) ?? pane.scrollHeight,
    });
  };

  return (
    <>
      <div className="specimen reveal">
        {/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- A scroll area must take keyboard focus. */}
        <div
          aria-label="Scroll area"
          className="reveal-pane"
          ref={setPane}
          role="region"
          tabIndex={0}
        >
          <p className="specimen-line">Scroll down.</p>
          {revealLines.map((line) =>
            pane ? (
              <ScrollReveal
                as="p"
                className="specimen-line"
                distance="large"
                duration="slow"
                key={[line, run].join(":")}
                observerRoot={pane}
                once={repeats === "once"}
                rootMargin="0px 0px -30% 0px"
                threshold={0}
              >
                {line}
              </ScrollReveal>
            ) : (
              <p className="specimen-line" key={line}>
                {line}
              </p>
            ),
          )}
        </div>
        {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
        <span aria-hidden="true" className="reveal-mark">
          Reveals start above this line
        </span>
      </div>
      <Controls
        action={
          <>
            <button
              className="doc-button"
              type="button"
              onClick={() => {
                pane?.scrollTo({ behavior: "instant", top: 0 });
                setRun(run + 1);
              }}
            >
              Start over
            </button>
            <button className="doc-button doc-button-primary" type="button" onClick={scrollOn}>
              Scroll on
            </button>
          </>
        }
        component="scroll-reveal"
        settings={{
          distance: defaultMotionTokens.distance.large.toString(),
          duration: defaultMotionTokens.duration.slow.toString(),
          once: repeats === "once" ? "1" : "0",
          revealMargin: "late",
          threshold: "0",
        }}
      >
        <Choice
          label="Plays"
          options={[
            ["once", "Once"],
            ["always", "Every time"],
          ]}
          value={repeats}
          onChange={setRepeats}
        />
      </Controls>
    </>
  );
}

/** Drawn on ones: a new drawing for each of the 24 frames in a second. */
const drawingsPerSecond = 24;
const films = {
  "1 s": { name: "1 second", seconds: 1 },
  "1 min": { name: "1 minute", seconds: 60 },
  "22 min": { name: "22 minutes", seconds: 22 * 60 },
  "90 min": { name: "90 minutes", seconds: 90 * 60 },
} as const;

type FilmLength = keyof typeof films;

const filmLengths = (Object.keys(films) as FilmLength[]).map((length) => [length, length] as const);
const countDrawings = (length: FilmLength) => films[length].seconds * drawingsPerSecond;
const wholeNumbers = { maximumFractionDigits: 0 };
const countPlaces = (value: number) => value.toLocaleString("en-US").length;

function NumberTickerSpecimen() {
  const [{ from, to }, setCount] = useState<{ readonly from: FilmLength; readonly to: FilmLength }>(
    { from: "1 s", to: "1 min" },
  );
  const [start, end] = [countDrawings(from), countDrawings(to)];

  return (
    <>
      <div
        className="specimen count"
        style={{ "--kept": Math.min(countPlaces(start), countPlaces(end)) } as CSSProperties}
      >
        <NumberTicker
          announce="polite"
          as="output"
          className="count-value"
          duration="slow"
          formatOptions={wholeNumbers}
          from={start}
          locale="en-US"
          value={end}
        />
        <p className="doc-lead">drawings for {films[to].name} of film, one for every frame</p>
      </div>
      <Controls
        component="number-ticker"
        settings={{
          duration: defaultMotionTokens.duration.slow.toString(),
          from: start.toString(),
          prefix: "",
          value: end.toString(),
        }}
      >
        <Choice
          label="Film length"
          options={filmLengths}
          value={to}
          onChange={(next) => {
            if (next !== to) {
              setCount({ from: to, to: next });
            }
          }}
        />
      </Controls>
    </>
  );
}

const days = ["Yesterday", "Today", "Tomorrow"] as const;
const travels = [
  ["small", "Small"],
  ["medium", "Medium"],
  ["large", "Large"],
] as const;

type Day = (typeof days)[number];

const getDay = (day: Day) => day;

function describeMove(from: Day | undefined, to: Day, reducedMotion: boolean) {
  if (!from) {
    return "You are here. Go back a day, or on to the next.";
  }
  const ahead = days.indexOf(to) > days.indexOf(from);
  if (reducedMotion) {
    return `${to} is ${ahead ? "ahead of" : "behind"} ${from.toLowerCase()}. It opened at once.`;
  }
  return ahead
    ? `${to} is ahead of ${from.toLowerCase()}, so it came from the right.`
    : `${to} is behind ${from.toLowerCase()}, so it came from the left.`;
}

function AnimatedTabsSpecimen() {
  const reducedMotion = useReducedMotion();
  const [distance, setDistance] = useState<(typeof travels)[number][0]>("large");
  const [{ from, to }, setMove] = useState<{ readonly from?: Day; readonly to: Day }>({
    to: "Today",
  });

  return (
    <>
      <div className="specimen">
        <AnimatedTabs
          aria-label="Three days"
          className="days"
          distance={distance}
          getLabel={getDay}
          getValue={getDay}
          items={days}
          value={to}
          onValueChange={(next) => {
            setMove({ from: to, to: next });
          }}
        >
          {(day) => <p className="specimen-line">{describeMove(from, day, reducedMotion)}</p>}
        </AnimatedTabs>
      </div>
      <Controls
        component="animated-tabs"
        settings={{ distance: defaultMotionTokens.distance[distance].toString() }}
      >
        <Choice label="Travel" options={travels} value={distance} onChange={setDistance} />
      </Controls>
    </>
  );
}

function MotionDialogSpecimen() {
  const [dismissible, setDismissible] = useState(true);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [returned, setReturned] = useState(false);

  return (
    <>
      <div className="specimen doc-stage">
        <div className="handover">
          <p className="specimen-line">
            {returned ? "And focus is back out here." : "Focus is out here."}
          </p>
          <MotionDialog
            closeClassName="doc-button handover-close"
            contentClassName="handover-dialog"
            description="Press Tab as often as you like. Focus stays inside until this has left, then goes back to the button you pressed."
            dismissible={dismissible}
            open={open}
            overlayClassName="handover-overlay"
            portalContainer={host}
            title="Now it is in here."
            trigger={
              <button className="doc-button doc-button-primary" type="button">
                Open the dialog
              </button>
            }
            onAfterClose={() => {
              setReturned(true);
            }}
            onOpenChange={setOpen}
          >
            <button
              className="doc-button doc-button-primary"
              type="button"
              onClick={() => {
                setOpen(false);
              }}
            >
              Give it back
            </button>
          </MotionDialog>
        </div>
      </div>
      {/* Outside the stage, whose containment would hold the overlay in. */}
      <div ref={setHost} />
      <Controls component="motion-dialog" settings={{ dismissible: dismissible ? "1" : "0" }}>
        <Switch
          label="Escape or a click outside closes it"
          checked={dismissible}
          onChange={setDismissible}
        />
      </Controls>
    </>
  );
}

const questions = [
  {
    answer: "As tall as these words need, and no taller. It measures them first.",
    id: "short",
    question: "How tall is this?",
  },
  {
    answer:
      "Taller, because there is more to read. Nobody set a height for either panel. When one closes while another opens, each runs its own course: the one that leaves is quicker, so the one you asked for gets the attention. From the moment it starts to close, a panel is out of reach of the keyboard and screen readers.",
    id: "long",
    question: "And with more to say?",
  },
  {
    answer: "Press again before it has finished. It turns around from wherever it is.",
    id: "turn",
    question: "What if I change my mind?",
  },
] as const;

type Question = (typeof questions)[number];

const getQuestion = ({ question }: Question) => question;
const getQuestionId = ({ id }: Question) => id;
const getAnswer = ({ answer }: Question) => <p>{answer}</p>;

function AnimatedAccordionSpecimen() {
  const [mode, setMode] = useState<AnimatedAccordionMode>("single");
  const props = {
    "aria-label": "Questions about this accordion",
    bodyClassName: "questions-body",
    children: getAnswer,
    className: "questions",
    getLabel: getQuestion,
    getValue: getQuestionId,
    headingLevel: 4,
    items: questions,
  } as const;

  return (
    <>
      <div className="specimen">
        {mode === "single" ? (
          <AnimatedAccordion<Question, Question["id"]> {...props} defaultValue="short" key={mode} />
        ) : (
          <AnimatedAccordion<Question, Question["id"]>
            {...props}
            defaultValue={["short"]}
            key={mode}
            mode="multiple"
          />
        )}
      </div>
      <Controls component="animated-accordion" settings={{ accordionMode: mode }}>
        <Choice
          label="Keeps open"
          options={[
            ["single", "One"],
            ["multiple", "Any number"],
          ]}
          value={mode}
          onChange={setMode}
        />
      </Controls>
    </>
  );
}

const places = ["First", "Second", "Third", "Fourth", "Fifth"] as const;
const intervals = [
  ["tight", "Tight"],
  ["normal", "Normal"],
  ["relaxed", "Relaxed"],
] as const satisfies readonly (readonly [StaggerInterval, string])[];

type Place = (typeof places)[number];

const getPlace = (place: Place) => place;

/** The even ones in order, then the odd ones backwards. With all five, every one of them moves. */
const shuffle = (items: readonly Place[]) => [
  ...items.filter((_, index) => index % 2 === 1),
  ...items.filter((_, index) => index % 2 === 0).reverse(),
];

function StaggeredListSpecimen() {
  const [interval, chooseInterval] = useState<(typeof intervals)[number][0]>("normal");
  const [items, setItems] = useState<readonly Place[]>(places);
  const [run, setRun] = useState(0);
  const replayButton = useRef<HTMLButtonElement>(null);

  const replay = () => {
    setItems(places);
    setRun(run + 1);
  };

  return (
    <>
      <div className="specimen">
        <StaggeredList
          aria-label="Five places"
          as="ol"
          className="places"
          getKey={getPlace}
          interval={interval}
          items={items}
          key={run}
        >
          {(place) => (
            <>
              <span>{place}</span>
              <button
                aria-label={`Remove ${place}`}
                className="doc-button"
                type="button"
                onClick={() => {
                  // Focus moves to a neighbor by itself, but the last item has none.
                  if (items.length === 1) {
                    replayButton.current?.focus();
                  }
                  setItems(items.filter((item) => item !== place));
                }}
              >
                <X aria-hidden="true" size={22} />
              </button>
            </>
          )}
        </StaggeredList>
      </div>
      <Controls
        action={
          <>
            <button
              className="doc-button"
              disabled={items.length < 2}
              type="button"
              onClick={() => {
                setItems(shuffle(items));
              }}
            >
              Shuffle
            </button>
            <button
              className="doc-button doc-button-primary"
              ref={replayButton}
              type="button"
              onClick={replay}
            >
              Replay
            </button>
          </>
        }
        component="staggered-list"
        settings={{ stagger: defaultMotionTokens.stagger[interval].toString() }}
      >
        <Choice
          label="Interval"
          options={intervals}
          value={interval}
          onChange={(next) => {
            chooseInterval(next);
            replay();
          }}
        />
      </Controls>
    </>
  );
}

const months = [
  { days: "31", name: "Jan" },
  { days: "28", name: "Feb" },
  { days: "31", name: "Mar" },
  { days: "30", name: "Apr" },
  { days: "31", name: "May" },
  { days: "30", name: "Jun" },
  { days: "31", name: "Jul" },
  { days: "31", name: "Aug" },
  { days: "30", name: "Sep" },
  { days: "31", name: "Oct" },
  { days: "30", name: "Nov" },
  { days: "31", name: "Dec" },
] as const;

type Month = (typeof months)[number];
type MonthFilter = "all" | Month["days"];

const getMonth = ({ name }: Month) => name;
const monthFilters: readonly FilterGridFilter<Month, MonthFilter>[] = [
  { label: "All", matches: () => true, value: "all" },
  { label: "30 days", matches: ({ days: count }) => count === "30", value: "30" },
  { label: "31 days", matches: ({ days: count }) => count === "31", value: "31" },
  { label: "Fewer", matches: ({ days: count }) => count === "28", value: "28" },
];

function countMonths(count: number, filter: FilterGridFilter<Month, MonthFilter> | undefined) {
  return filter?.value === "all"
    ? "A year has 12 months."
    : filter?.value === "28"
      ? "Only one has 28, or 29 in a leap year."
      : `${count.toString()} of them have ${filter?.value ?? ""} days.`;
}

const orders = [
  ["forward", "First"],
  ["reverse", "Last"],
] as const satisfies readonly (readonly [StaggerOrder, string])[];

function FilterGridSpecimen() {
  const [order, setOrder] = useState<StaggerOrder>("forward");

  return (
    <>
      <div className="specimen">
        <FilterGrid
          className="months"
          controlsClassName="doc-segmented"
          controlsLabel="Filter months by length"
          filters={monthFilters}
          getKey={getMonth}
          gridClassName="months-grid"
          items={months}
          key={order}
          order={order}
          resultClassName="specimen-line"
          resultLabel={countMonths}
        >
          {({ days: count, name }) => (
            <>
              <span>{name}</span>
              <small>{count}</small>
            </>
          )}
        </FilterGrid>
      </div>
      <Controls component="filter-grid" settings={{ order }}>
        <Choice label="Starts with the" options={orders} value={order} onChange={setOrder} />
      </Controls>
    </>
  );
}

const news = [
  "Point at this and it stays.",
  "Close one and the gap closes too.",
  "Press F8 to bring focus here.",
] as const;
const limits = [
  ["1", "One"],
  ["2", "Two"],
  ["3", "Three"],
] as const;
const noticePosition = {
  bottom: "var(--notices-bottom)",
  maxWidth: "none",
  position: "absolute",
  right: "var(--space-5)",
  top: "var(--notices-top)",
  width: "min(21rem, 100% - 2 * var(--space-5))",
  zIndex: 1,
} as const;

function ToastStackSpecimen() {
  const [items, setItems] = useState<readonly ToastStackItem<number>[]>([]);
  const [limit, setLimit] = useState<(typeof limits)[number][0]>("2");
  const [sent, setSent] = useState(0);

  return (
    <>
      <div className="specimen notices">
        <p className="specimen-line">
          {sent === 0 ? "News turns up at the edge." : "You can carry on with this."}
        </p>
        <ToastStack
          closeClassName="doc-button notice-close"
          contentClassName="notice"
          items={items}
          limit={Number(limit)}
          viewportStyle={noticePosition}
          onDismiss={(id) => {
            setItems((current) => current.filter((item) => item.id !== id));
          }}
        />
      </div>
      <Controls
        action={
          <button
            className="doc-button doc-button-primary"
            type="button"
            onClick={() => {
              const id = sent + 1;
              setSent(id);
              setItems([
                ...items,
                {
                  description:
                    items.length < Number(limit)
                      ? news[sent % news.length]
                      : "Waited until there was room.",
                  id,
                  title: `Notice ${id.toString()}`,
                },
              ]);
            }}
          >
            Send a notice
          </button>
        }
        component="toast-stack"
        settings={{ toastLimit: limit }}
      >
        <Choice label="Shows at most" options={limits} value={limit} onChange={setLimit} />
      </Controls>
    </>
  );
}

export const specimens: Readonly<Record<ComponentSlug, ComponentType>> = {
  "animated-accordion": AnimatedAccordionSpecimen,
  "animated-tabs": AnimatedTabsSpecimen,
  "filter-grid": FilterGridSpecimen,
  "motion-dialog": MotionDialogSpecimen,
  "number-ticker": NumberTickerSpecimen,
  "scroll-reveal": ScrollRevealSpecimen,
  "staggered-list": StaggeredListSpecimen,
  "text-reveal": TextRevealSpecimen,
  "toast-stack": ToastStackSpecimen,
};
