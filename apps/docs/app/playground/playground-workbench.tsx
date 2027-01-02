"use client";

import { MotionProvider, useReducedMotion } from "easecraft";
import { getComponent } from "easecraft-registry";
import { BookOpen, Play, RotateCcw } from "lucide-react";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ComponentType,
} from "react";

import { Switch } from "../design-system/switch";
import { CodePanel } from "./code-panel";
import { Segmented, SettingsGroup, type ChangeSetting } from "./controls";
import { CopyButton } from "./copy-button";
import type { StageFacts } from "./definitions/definition";
import type { FieldValue } from "./fields";
import {
  buildPlaygroundShareUrl,
  decodePlaygroundSearchParams,
  playgroundStorageKey,
  serializePlaygroundStorage,
} from "./playground-persistence";
import {
  changePlaygroundState,
  getActiveFields,
  getChangedFields,
  getDefaultPlaygroundState,
  getDefinition,
  getPlaygroundFields,
  toSettings,
  viewFields,
  type PlaygroundState,
} from "./playground-state";
import { stages } from "./stages";
import type { StageProps, Take } from "./stages/stage";
import { TimingChart } from "./timing-chart";
import "./stages/stages.css";
import "./workbench.css";

/** How long changes have to stop before the stage and the address follow them. */
const settleDelay = 250;
const slowdown = 4;

interface Bench {
  /** What the settings, the code and the timing show. */
  readonly live: PlaygroundState;
  readonly slowMotion: boolean;
  /** What the stage shows. It follows when there have been no changes for a moment. */
  readonly staged: PlaygroundState;
  readonly take: Take;
}

type Action =
  | {
      readonly changes: Readonly<Record<string, FieldValue | undefined>>;
      readonly later?: boolean;
      readonly type: "change";
    }
  | { readonly slowMotion: boolean; readonly type: "pace" }
  | { readonly type: "replay" }
  | { readonly type: "reset" }
  | { readonly type: "settle" };

/** Brings the stage up to date. It only plays if something changed that can be seen in motion. */
function settle(bench: Bench, live: PlaygroundState, asked?: boolean): Bench {
  const [next, shown] = [toSettings(live), toSettings(bench.staged)];
  const plays =
    asked !== undefined ||
    Object.entries(getPlaygroundFields(live.component)).some(
      ([name, field]) => field.plays && next[name] !== shown[name],
    );

  return {
    ...bench,
    live,
    staged: live,
    take: plays ? { asked: asked ?? false, count: bench.take.count + 1 } : bench.take,
  };
}

function reduce(bench: Bench, action: Action): Bench {
  const { live } = bench;

  switch (action.type) {
    case "change": {
      const next = changePlaygroundState(live, action.changes);
      return action.later ? { ...bench, live: next } : settle(bench, next);
    }

    case "pace":
      return settle({ ...bench, slowMotion: action.slowMotion }, live, false);

    case "replay":
      return settle(bench, live, true);

    case "reset": {
      // How people look at it is theirs. Only what they look at goes back.
      const { codeMode, contrast, viewport } = live;
      const standard = getDefaultPlaygroundState(live.component);
      return settle(
        bench,
        changePlaygroundState(standard, { codeMode, contrast, viewport }),
        false,
      );
    }

    case "settle":
      return settle(bench, live);
  }
}

/**
 * The address knows more than the server when someone comes back to an earlier page. Right after a
 * link it can still be the previous one, so it only counts for the same component.
 */
function open(initialState: PlaygroundState): Bench {
  const addressed =
    typeof window === "undefined"
      ? undefined
      : decodePlaygroundSearchParams(new URLSearchParams(window.location.search));
  const state = addressed?.component === initialState.component ? addressed : initialState;

  return { live: state, slowMotion: false, staged: state, take: { asked: false, count: 0 } };
}

/** Browsers can refuse these, for example in private windows or after too many changes. */
function attempt(action: () => void) {
  try {
    action();
  } catch {
    // The playground works without it.
  }
}

/** Keeps the address and the last session up to date, so a refresh or a link opens the same. */
function useMemory(state: PlaygroundState) {
  const addressed = useRef(state);

  useEffect(() => {
    attempt(() => {
      window.localStorage.setItem(playgroundStorageKey, serializePlaygroundStorage(state));
    });

    if (addressed.current !== state) {
      addressed.current = state;
      attempt(() => {
        window.history.replaceState(null, "", buildPlaygroundShareUrl(state, window.location.href));
      });
    }
  }, [state]);
}

/** The public props that the settings stand for. Slow motion stretches every time among them. */
function getMotionProps(state: PlaygroundState, slowMotion: boolean) {
  const settings = toSettings(state);

  return Object.fromEntries(
    Object.entries(getDefinition(state.component).fields).flatMap(([name, field]) => {
      const value = settings[name];
      const stretched = slowMotion && field.kind === "range" && field.unit === "ms";

      return field.prop === "" ? [] : [[field.prop, stretched ? Number(value) * slowdown : value]];
    }),
  );
}

/** Rests while someone drags a slider, because nothing on it changes before they stop. */
const Stage = memo(function Stage({
  onChange,
  onFacts,
  slowMotion,
  staged,
  take,
}: Pick<Bench, "slowMotion" | "staged" | "take"> & {
  readonly onChange: (changes: Readonly<Record<string, FieldValue | undefined>>) => void;
  readonly onFacts: (facts: StageFacts) => void;
}) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>();
  const motion = useMemo(() => getMotionProps(staged, slowMotion), [slowMotion, staged]);
  // The definition and the stage of a component agree on its settings. TypeScript cannot follow
  // that through a lookup.
  const Specimen = stages[staged.component] as unknown as ComponentType<
    Omit<StageProps<"text-reveal">, "change" | "motion" | "settings"> & {
      readonly change: typeof onChange;
      readonly motion: typeof motion;
      readonly settings: PlaygroundState;
    }
  >;

  useEffect(() => {
    if (!frame || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      setWidth(frame.clientWidth);
    });
    observer.observe(frame);
    return () => {
      observer.disconnect();
    };
  }, [frame]);

  return (
    <div className="bench-canvas" data-contrast={staged.contrast} data-viewport={staged.viewport}>
      <div className="bench-frame" ref={setFrame}>
        <div className="bench-frame-content">
          <Specimen
            change={onChange}
            frame={frame}
            motion={motion}
            settings={staged}
            take={take}
            onFacts={onFacts}
          />
        </div>
      </div>
      {width !== undefined && <p className="bench-width">{width} px</p>}
    </div>
  );
});

const views = [
  ["settings", "Settings"],
  ["timing", "Timing"],
  ["code", "Code"],
] as const;
const sideViews = views.filter(([view]) => view !== "timing");

function Panels({
  bench,
  dispatch,
}: {
  readonly bench: Bench;
  readonly dispatch: (action: Action) => void;
}) {
  const id = useId();
  // Also true when the system asks for it.
  const still = useReducedMotion();
  const [facts, setFacts] = useState<StageFacts>({ lines: 1 });
  const [view, setView] = useState<string>("settings");
  const { live, slowMotion } = bench;
  const { docsPath, name } = getComponent(live.component);
  const definition = getDefinition(live.component);
  const settings = toSettings(live);
  const changed = getChangedFields(live);
  const fields = getActiveFields(live);

  const changeSetting: ChangeSetting = useCallback(
    (setting, value, later) => {
      dispatch({ changes: { [setting]: value }, type: "change", ...(later ? { later } : {}) });
    },
    [dispatch],
  );
  const changeFromStage = useCallback(
    (changes: Readonly<Record<string, FieldValue | undefined>>) => {
      dispatch({ changes, type: "change" });
    },
    [dispatch],
  );

  return (
    <main className="bench" data-view={view}>
      <header className="bench-band">
        <h1>{name}</h1>
        <div className="bench-band-actions">
          <a className="doc-button" href={docsPath}>
            <BookOpen aria-hidden="true" size={16} />
            <span>Read the docs</span>
          </a>
          <CopyButton
            getText={() => buildPlaygroundShareUrl(live, window.location.href)}
            what="link"
          >
            Copy link
          </CopyButton>
          <button
            className="doc-button"
            type="button"
            onClick={() => {
              dispatch({ type: "reset" });
            }}
          >
            <RotateCcw aria-hidden="true" size={16} />
            <span>Reset</span>
          </button>
        </div>
      </header>

      {/* The layout decides which one shows. Beside the stage, the timing is always in view. */}
      <div className="bench-views">
        <Segmented aria-label="Show" options={views} value={view} onChange={setView} />
        <Segmented
          aria-label="Show"
          options={sideViews}
          value={view === "timing" ? "settings" : view}
          onChange={setView}
        />
      </div>

      <section aria-labelledby={`${id}-settings`} className="bench-settings">
        <h2 id={`${id}-settings`}>Settings</h2>
        {definition.groups.map((group) => (
          <SettingsGroup
            changed={changed}
            fields={fields}
            group={group}
            key={group.title}
            settings={settings}
            onChange={changeSetting}
          />
        ))}
      </section>

      <section aria-labelledby={`${id}-stage`} className="bench-stage">
        <h2 id={`${id}-stage`}>Stage</h2>
        <div className="bench-toolbar">
          <div className="bench-viewports">
            <Segmented
              aria-label={viewFields.viewport.label}
              options={viewFields.viewport.options}
              value={live.viewport}
              onChange={(viewport) => {
                changeSetting("viewport", viewport);
              }}
            />
          </div>
          <div aria-label={viewFields.contrast.label} className="bench-swatches" role="group">
            {viewFields.contrast.options.map(([contrast, label]) => (
              <button
                aria-label={label}
                aria-pressed={contrast === live.contrast}
                data-contrast={contrast}
                key={contrast}
                title={label}
                type="button"
                onClick={() => {
                  changeSetting("contrast", contrast);
                }}
              />
            ))}
          </div>
          <button
            className="doc-button doc-button-primary"
            type="button"
            onClick={() => {
              dispatch({ type: "replay" });
            }}
          >
            <Play aria-hidden="true" size={16} />
            Replay
          </button>
        </div>
        <Stage
          slowMotion={slowMotion}
          staged={bench.staged}
          take={bench.take}
          onChange={changeFromStage}
          onFacts={setFacts}
        />
      </section>

      <section aria-labelledby={`${id}-timing`} className="bench-timing">
        <div className="bench-timing-head">
          <h2 id={`${id}-timing`}>Timing</h2>
          <Switch
            checked={slowMotion}
            disabled={still}
            label="Slow motion"
            onChange={(slow) => {
              dispatch({ slowMotion: slow, type: "pace" });
            }}
          />
          <Switch
            checked={live.reducedMotion}
            label={viewFields.reducedMotion.label}
            onChange={(reducedMotion) => {
              changeSetting("reducedMotion", reducedMotion);
            }}
          />
          {still && !live.reducedMotion && (
            <p className="bench-still">Your system asks for less motion, so nothing moves.</p>
          )}
        </div>
        <TimingChart
          pace={slowMotion ? slowdown : 1}
          still={still}
          take={bench.take.count}
          tracks={definition.tracks(settings, facts)}
        />
      </section>

      <section aria-labelledby={`${id}-code`} className="bench-code">
        <h2 id={`${id}-code`}>Code</h2>
        <CodePanel
          state={live}
          onModeChange={(codeMode) => {
            changeSetting("codeMode", codeMode);
          }}
        />
      </section>
    </main>
  );
}

export function PlaygroundWorkbench({ initialState }: { readonly initialState: PlaygroundState }) {
  const [bench, dispatch] = useReducer(reduce, initialState, open);
  const { live, staged } = bench;

  useMemory(staged);

  useEffect(() => {
    if (live === staged) {
      return undefined;
    }

    const timer = setTimeout(() => {
      dispatch({ type: "settle" });
    }, settleDelay);
    return () => {
      clearTimeout(timer);
    };
  }, [live, staged]);

  return (
    <MotionProvider reducedMotion={staged.reducedMotion ? "always" : "system"}>
      <Panels bench={bench} dispatch={dispatch} />
    </MotionProvider>
  );
}
