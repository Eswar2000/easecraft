import { animate } from "animejs/animation";
import { createScope, type Scope } from "animejs/scope";
import {
  createElement,
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type ComponentRef,
  type ForwardedRef,
  type JSX,
  type ReactElement,
  type Ref,
} from "react";
import type { DistanceTokens, DurationTokens, EasingTokens } from "easecraft-tokens";

import { useMotionSnapshot } from "./motion-provider.js";

export type ScrollRevealPreset = "fade" | "rise" | "fade-rise";
export type ScrollRevealState = "visible" | "waiting" | "revealing" | "revealed";
export type ScrollRevealDuration = keyof DurationTokens | number;
export type ScrollRevealDistance = keyof DistanceTokens | number;
export type ScrollRevealEasing = keyof EasingTokens | (string & Record<never, never>);
export type ScrollRevealTagName = keyof HTMLElementTagNameMap & keyof JSX.IntrinsicElements;
export type ScrollRevealThreshold = number | readonly number[];

interface ScrollRevealOwnProps<TagName extends ScrollRevealTagName> {
  readonly as?: TagName;
  readonly delay?: number;
  readonly distance?: ScrollRevealDistance;
  readonly duration?: ScrollRevealDuration;
  readonly easing?: ScrollRevealEasing;
  readonly observerRoot?: Element | Document | null;
  readonly onReveal?: () => void;
  readonly onVisibilityChange?: (visible: boolean) => void;
  readonly once?: boolean;
  readonly preset?: ScrollRevealPreset;
  readonly rootMargin?: string;
  readonly threshold?: ScrollRevealThreshold;
}

export type ScrollRevealProps<TagName extends ScrollRevealTagName = "div"> =
  ScrollRevealOwnProps<TagName> &
    Omit<ComponentPropsWithoutRef<TagName>, keyof ScrollRevealOwnProps<TagName>>;

type ScrollRevealComponent = <TagName extends ScrollRevealTagName = "div">(
  props: ScrollRevealProps<TagName> & { readonly ref?: Ref<ComponentRef<TagName>> },
) => ReactElement | null;

interface MotionStyleSnapshot {
  readonly opacity: string;
  readonly transform: string;
}

function assignRef(ref: ForwardedRef<HTMLElement>, value: HTMLElement | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

function resolveDuration(duration: ScrollRevealDuration, tokens: DurationTokens): number {
  return typeof duration === "number" ? duration : tokens[duration];
}

function resolveDistance(distance: ScrollRevealDistance, tokens: DistanceTokens): number {
  return typeof distance === "number" ? distance : tokens[distance];
}

function resolveEasing(easing: ScrollRevealEasing, tokens: EasingTokens): string {
  return Object.hasOwn(tokens, easing) ? tokens[easing as keyof EasingTokens] : easing;
}

function normalizeThreshold(threshold: ScrollRevealThreshold): number | number[] {
  if (typeof threshold === "number") {
    return Math.max(0, Math.min(1, threshold));
  }

  return [...new Set(threshold.map((value) => Math.max(0, Math.min(1, value))))].sort(
    (first, second) => first - second,
  );
}

function getMotionStyle(element: HTMLElement): MotionStyleSnapshot {
  return {
    opacity: element.style.opacity,
    transform: element.style.transform,
  };
}

function applyMotionStyle(element: HTMLElement, snapshot: MotionStyleSnapshot) {
  element.style.opacity = snapshot.opacity;
  element.style.transform = snapshot.transform;
}

function ScrollRevealImplementation(
  {
    as,
    delay = 0,
    distance = "medium",
    duration = "normal",
    easing = "enter",
    observerRoot = null,
    onReveal,
    onVisibilityChange,
    once = true,
    preset = "fade-rise",
    rootMargin = "0px 0px -10% 0px",
    threshold = 0.15,
    ...elementProps
  }: ScrollRevealProps<ScrollRevealTagName>,
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const hostTag = as ?? "div";
  const { reducedMotion, tokens } = useMotionSnapshot();
  const rootRef = useRef<HTMLElement>(null);
  const onRevealRef = useRef(onReveal);
  const onVisibilityChangeRef = useRef(onVisibilityChange);
  const normalizedThreshold = normalizeThreshold(threshold);
  // An equivalent inline array must not rearm a completed reveal on a parent render.
  const thresholdKey =
    typeof normalizedThreshold === "number" ? normalizedThreshold : normalizedThreshold.join(",");
  const thresholdRef = useRef(normalizedThreshold);

  useLayoutEffect(() => {
    onRevealRef.current = onReveal;
    onVisibilityChangeRef.current = onVisibilityChange;
    thresholdRef.current = normalizedThreshold;
  }, [normalizedThreshold, onReveal, onVisibilityChange]);

  // Before the browser paints, so that waiting content does not show for a moment first.
  useLayoutEffect(() => {
    const root = rootRef.current;

    if (!root || reducedMotion === undefined) {
      return undefined;
    }

    const element = root;
    const authoredStyle = getMotionStyle(element);
    let transitionScope: Scope | null = null;
    let transitionId = 0;
    let observing = true;
    let triggered = false;

    function restoreVisible(state: Extract<ScrollRevealState, "visible" | "revealed">) {
      transitionScope?.revert();
      transitionScope = null;
      applyMotionStyle(element, authoredStyle);
      element.dataset["easecraftScrollState"] = state;
    }

    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      restoreVisible(reducedMotion ? "revealed" : "visible");
      return undefined;
    }

    function hide() {
      transitionScope?.revert();
      transitionScope = null;
      applyMotionStyle(element, authoredStyle);
      // Only transparent, so the keyboard and screen readers can still reach it.
      element.style.opacity = "0";
      element.dataset["easecraftScrollState"] = "waiting";
    }

    function disconnect() {
      if (observing) {
        observing = false;
        observer.disconnect();
        element.removeEventListener("focusin", showFocus);
      }
    }

    function finish() {
      triggered = true;
      transitionId += 1;
      restoreVisible("revealed");

      if (once) {
        disconnect();
      }

      onVisibilityChangeRef.current?.(true);
      onRevealRef.current?.();
    }

    // People have to see where the focus is, so what gets it neither waits nor moves.
    function showFocus() {
      if (element.dataset["easecraftScrollState"] !== "revealed") {
        finish();
      }
    }

    function reveal(entry: IntersectionObserverEntry) {
      triggered = true;
      transitionId += 1;
      const currentTransitionId = transitionId;
      applyMotionStyle(element, authoredStyle);
      element.dataset["easecraftScrollState"] = "revealing";
      transitionScope = createScope({ root: element });
      const resolvedDistance = resolveDistance(distance, tokens.distance);
      // A repeat reveal must not move itself completely outside the root and restart.
      const travel = once
        ? resolvedDistance
        : Math.sign(resolvedDistance) *
          Math.min(Math.abs(resolvedDistance), entry.intersectionRect.height);
      const resolvedDuration = resolveDuration(duration, tokens.duration);
      const resolvedEasing = resolveEasing(easing, tokens.easing);

      transitionScope.add(() => {
        animate(element, {
          delay,
          duration: resolvedDuration,
          ease: resolvedEasing,
          onComplete: () => {
            if (currentTransitionId === transitionId && transitionScope) {
              finish();
            }
          },
          ...(preset === "rise" ? {} : { opacity: [0, 1] }),
          ...(preset === "fade" ? {} : { y: [travel, 0] }),
        });
      });
    }

    const observerThreshold = thresholdRef.current;
    const thresholds =
      typeof observerThreshold === "number" ? [observerThreshold] : observerThreshold;
    const minimumRatio = thresholds[0] ?? 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!observing || entry.target !== element) {
            continue;
          }

          if (entry.isIntersecting) {
            if (!triggered && entry.intersectionRatio >= minimumRatio) {
              // It is still visible if it had the focus when it left.
              if (element.dataset["easecraftScrollState"] === "revealed") {
                finish();
              } else {
                reveal(entry);
              }
            }
          } else if (!once && triggered) {
            transitionId += 1;
            triggered = false;

            if (element.contains(document.activeElement)) {
              restoreVisible("revealed");
            } else {
              hide();
            }

            onVisibilityChangeRef.current?.(false);
          }
        }
      },
      {
        root: observerRoot,
        rootMargin,
        // Observe zero separately so a downward threshold crossing isn't mistaken for a full exit.
        threshold: !once && minimumRatio > 0 ? [0, ...thresholds] : observerThreshold,
      },
    );

    hide();
    observer.observe(element);
    element.addEventListener("focusin", showFocus);

    // The focus can be here already, for example from before the page hydrated.
    if (element.contains(document.activeElement)) {
      showFocus();
    }

    return () => {
      transitionId += 1;
      disconnect();
      transitionScope?.revert();
      applyMotionStyle(element, authoredStyle);
    };
  }, [
    delay,
    distance,
    duration,
    easing,
    hostTag,
    observerRoot,
    once,
    preset,
    reducedMotion,
    rootMargin,
    thresholdKey,
    tokens,
  ]);

  const mergedRef = useCallback(
    (element: HTMLElement | null) => {
      rootRef.current = element;
      assignRef(forwardedRef, element);
    },
    [forwardedRef],
  );
  const hostProps = {
    ...elementProps,
    "data-easecraft-scroll-reveal": "",
    "data-easecraft-scroll-state": "visible",
    ref: mergedRef,
  };

  return createElement(
    hostTag,
    // `hostTag` is restricted to intrinsic HTML elements, never function components.
    // eslint-disable-next-line react-hooks/refs
    hostProps,
  );
}

const ForwardedScrollReveal = forwardRef(ScrollRevealImplementation);
ForwardedScrollReveal.displayName = "ScrollReveal";

export const ScrollReveal = ForwardedScrollReveal as ScrollRevealComponent;
