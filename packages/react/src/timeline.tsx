import {
  createElement,
  forwardRef,
  useCallback,
  type ComponentPropsWithoutRef,
  type ComponentRef,
  type ForwardedRef,
  type JSX,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";

import { useTimeline, type TimelineControls, type TimelineSetup } from "./use-timeline.js";
import type { AnimeTargetElement } from "./use-anime.js";

export type TimelineTagName = keyof JSX.IntrinsicElements;
export type TimelineChildren = ReactNode | ((controls: TimelineControls) => ReactNode);
type TimelineRootElement<TagName extends TimelineTagName> = Extract<
  ComponentRef<TagName>,
  AnimeTargetElement
>;

interface TimelineOwnProps<TagName extends TimelineTagName> {
  readonly as?: TagName;
  readonly autoplay?: boolean;
  readonly children?: TimelineChildren;
  readonly onComplete?: () => void;
  readonly setup: TimelineSetup<TimelineRootElement<TagName>>;
}

export type TimelineProps<TagName extends TimelineTagName = "div"> = TimelineOwnProps<TagName> &
  Omit<ComponentPropsWithoutRef<TagName>, keyof TimelineOwnProps<TagName>>;

type TimelineComponent = <TagName extends TimelineTagName = "div">(
  props: TimelineProps<TagName> & { readonly ref?: Ref<ComponentRef<TagName>> },
) => ReactElement | null;

function assignRef(ref: ForwardedRef<AnimeTargetElement>, value: AnimeTargetElement | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

function TimelineImplementation(
  {
    as,
    autoplay = true,
    children,
    onComplete,
    setup,
    ...elementProps
  }: TimelineProps<TimelineTagName>,
  forwardedRef: ForwardedRef<AnimeTargetElement>,
) {
  const hostTag = as ?? "div";
  const setupTimeline = useCallback<TimelineSetup<AnimeTargetElement>>(
    (context) => {
      if (context.root.localName !== hostTag) {
        return undefined;
      }

      return setup(context);
    },
    [hostTag, setup],
  );
  const { controls, rootRef } = useTimeline(setupTimeline, {
    autoplay,
    ...(onComplete ? { onComplete } : {}),
  });
  const mergedRef = useCallback(
    (element: AnimeTargetElement | null) => {
      rootRef.current = element;
      assignRef(forwardedRef, element);
    },
    [forwardedRef, rootRef],
  );
  const renderedChildren = typeof children === "function" ? children(controls) : children;

  // `hostTag` is restricted to intrinsic DOM elements, never function components.
  // eslint-disable-next-line react-hooks/refs
  return createElement(hostTag, { ...elementProps, ref: mergedRef }, renderedChildren);
}

const ForwardedTimeline = forwardRef(TimelineImplementation);
ForwardedTimeline.displayName = "Timeline";

export const Timeline = ForwardedTimeline as unknown as TimelineComponent;
