import { createScope, type Scope } from "animejs/scope";
import { createTimeline, type Timeline as AnimeTimeline } from "animejs/timeline";
import type {
  AnimationParams,
  TargetsParam,
  TimelinePosition as AnimeTimelinePosition,
} from "animejs";
import { useCallback, useMemo, useRef, type RefObject } from "react";
import type { MotionTokens } from "easecraft-tokens";

import { useIsomorphicLayoutEffect, useMotionSnapshot } from "./motion-provider.js";
import type { AnimeTargetElement } from "./use-anime.js";

export type TimelinePosition = AnimeTimelinePosition;
export type TimelineTarget = TargetsParam;
export type TimelineAnimation = AnimationParams;

export interface TimelineBuilder {
  readonly add: (
    targets: TimelineTarget,
    animation: TimelineAnimation,
    position?: TimelinePosition,
  ) => TimelineBuilder;
  readonly label: (name: string, position?: TimelinePosition) => TimelineBuilder;
}

export interface TimelineSetupContext<ElementType extends AnimeTargetElement = HTMLDivElement> {
  readonly reducedMotion: boolean;
  readonly root: ElementType;
  readonly scope: Scope;
  readonly timeline: TimelineBuilder;
  readonly tokens: MotionTokens;
}

export type TimelineSetup<ElementType extends AnimeTargetElement = HTMLDivElement> = (
  context: TimelineSetupContext<ElementType>,
) => undefined | (() => void);

export interface TimelineControls {
  readonly pause: () => void;
  readonly play: () => void;
  readonly restart: () => void;
  readonly reverse: () => void;
  readonly seek: (time: number) => void;
}

export interface UseTimelineOptions {
  readonly autoplay?: boolean;
  readonly onComplete?: () => void;
}

export interface UseTimelineResult<ElementType extends AnimeTargetElement = HTMLDivElement> {
  readonly controls: TimelineControls;
  readonly rootRef: RefObject<ElementType | null>;
}

function createBuilder(timeline: AnimeTimeline): TimelineBuilder {
  const builder: TimelineBuilder = {
    add(targets, animation, position) {
      timeline.add(targets, animation, position);
      return builder;
    },
    label(name, position) {
      timeline.label(name, position);
      return builder;
    },
  };

  return builder;
}

export function useTimeline<ElementType extends AnimeTargetElement = HTMLDivElement>(
  setup: TimelineSetup<ElementType>,
  { autoplay = true, onComplete }: UseTimelineOptions = {},
): UseTimelineResult<ElementType> {
  const rootRef = useRef<ElementType>(null);
  const timelineRef = useRef<AnimeTimeline>(null);
  const timelineGenerationRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const { reducedMotion, tokens } = useMotionSnapshot();

  reducedMotionRef.current = reducedMotion === true;

  useIsomorphicLayoutEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const pause = useCallback(() => {
    timelineRef.current?.pause();
  }, []);
  const play = useCallback(() => {
    const timeline = timelineRef.current;

    if (reducedMotionRef.current) {
      if (timeline?.reversed) {
        timeline.alternate();
      }
      timeline?.complete();
    } else {
      timeline?.play();
    }
  }, []);
  const restart = useCallback(() => {
    const timeline = timelineRef.current;

    timeline?.restart();

    if (reducedMotionRef.current) {
      timeline?.complete();
    }
  }, []);
  const reverse = useCallback(() => {
    const timeline = timelineRef.current;

    timeline?.reverse();

    if (reducedMotionRef.current) {
      timeline?.complete();
    }
  }, []);
  const seek = useCallback((time: number) => {
    if (!Number.isFinite(time) || time < 0) {
      throw new RangeError("Timeline seek time must be a finite, non-negative number.");
    }

    timelineRef.current?.seek(time);
  }, []);
  const controls = useMemo<TimelineControls>(
    () => ({ pause, play, restart, reverse, seek }),
    [pause, play, restart, reverse, seek],
  );

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;

    if (!root || reducedMotion === undefined) {
      return undefined;
    }

    const scope = createScope({ root });
    const generation = timelineGenerationRef.current + 1;
    let setupCleanup: undefined | (() => void);
    let timeline: AnimeTimeline | undefined;

    timelineGenerationRef.current = generation;

    scope.add(() => {
      timeline = createTimeline({
        autoplay: reducedMotion ? false : autoplay,
        onComplete: () => {
          const completedTimeline = timeline;

          queueMicrotask(() => {
            if (
              timelineGenerationRef.current === generation &&
              timelineRef.current === completedTimeline
            ) {
              onCompleteRef.current?.();
            }
          });
        },
      });
      timelineRef.current = timeline;
      setupCleanup = setup({
        reducedMotion,
        root,
        scope,
        timeline: createBuilder(timeline),
        tokens,
      });

      if (reducedMotion && autoplay) {
        timeline.complete();
      } else if (autoplay && timeline.duration > 0) {
        // Anime.js can skip the first frame, which would still show how the first step ends.
        timeline.seek(0, true);
      }
    });

    return () => {
      if (timelineRef.current === timeline) {
        timelineRef.current = null;
      }

      setupCleanup?.();
      scope.revert();
    };
  }, [autoplay, reducedMotion, setup, tokens]);

  return { controls, rootRef };
}
