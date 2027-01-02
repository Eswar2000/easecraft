import { animate } from "animejs/animation";
import { createScope } from "animejs/scope";
import { stagger } from "animejs/utils";
import {
  Component,
  createElement,
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ComponentRef,
  type ForwardedRef,
  type Key,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import type { EasingTokens } from "easecraft-tokens";

import { useMotionConfig } from "./motion-provider.js";
import type {
  StaggerDistance,
  StaggerDuration,
  StaggerEasing,
  StaggerInterval,
  StaggerOrder,
  StaggerPreset,
} from "./stagger.js";

export type StaggeredListTagName = "ol" | "ul";
export type StaggeredListItemState = "entering" | "present" | "exiting";

interface StaggeredListOwnProps<Item, TagName extends StaggeredListTagName> {
  readonly as?: TagName;
  readonly children: (item: Item, state: StaggeredListItemState) => ReactNode;
  readonly delay?: number;
  readonly distance?: StaggerDistance;
  readonly duration?: StaggerDuration;
  readonly easing?: StaggerEasing;
  readonly exitDuration?: StaggerDuration;
  readonly exitEasing?: StaggerEasing;
  readonly getKey: (item: Item) => Key;
  readonly interval?: StaggerInterval;
  readonly items: readonly Item[];
  readonly maxDelay?: StaggerDuration;
  readonly order?: StaggerOrder;
  readonly preset?: StaggerPreset;
  readonly reorderEasing?: StaggerEasing;
}

export type StaggeredListProps<
  Item,
  TagName extends StaggeredListTagName = "ul",
> = StaggeredListOwnProps<Item, TagName> &
  Omit<ComponentPropsWithoutRef<TagName>, keyof StaggeredListOwnProps<Item, TagName>>;

type StaggeredListComponent = <Item, TagName extends StaggeredListTagName = "ul">(
  props: StaggeredListProps<Item, TagName> & { readonly ref?: Ref<ComponentRef<TagName>> },
) => ReactElement | null;

interface ListRecord<Item> {
  readonly id: string;
  readonly item: Item;
  readonly key: Key;
  /**
   * When some items leave and others arrive, one side goes first. In a plain list the new ones are
   * "waiting", without taking up space, until the others have left. In a collection the old ones are
   * "held" in place until the new ones have arrived. Neither lasts longer than the next change, so
   * a list that changes all the time still shows what is in it.
   */
  readonly state: StaggeredListItemState | "held" | "waiting";
}

/** Where an item is on screen and how visible it is, in the middle of a motion or not. */
interface ItemAppearance {
  readonly left: number;
  readonly opacity: number;
  readonly top: number;
}

interface ItemMotion {
  readonly deltaX: number;
  readonly deltaY: number;
  readonly element: HTMLLIElement;
  readonly id: string;
  /** Goes on from how the item looked, instead of starting at the beginning. */
  readonly interrupted: boolean;
  readonly opacity: number;
}

type ListElement = HTMLOListElement | HTMLUListElement;

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function assignRef(ref: ForwardedRef<ListElement>, value: ListElement | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

function serializeKey(key: Key): string {
  return `${typeof key}:${String(key)}`;
}

function createRecords<Item>(
  items: readonly Item[],
  getKey: (item: Item) => Key,
): ListRecord<Item>[] {
  const ids = new Set<string>();

  return items.map((item) => {
    const key = getKey(item);
    const id = serializeKey(key);

    if (ids.has(id)) {
      throw new Error(`StaggeredList received a duplicate key: ${String(key)}`);
    }

    ids.add(id);

    return { id, item, key, state: "entering" };
  });
}

/** Gives the other side its turn: lets waiting items in, or held items go. */
function settleRecords<Item>(records: readonly ListRecord<Item>[]): ListRecord<Item>[] {
  const arriving = records.some((record) => record.state === "entering");
  const leaving = records.some((record) => record.state === "exiting");

  return records.map((record) => {
    if (record.state === "waiting" && !leaving) {
      return { ...record, state: "entering" };
    }

    return record.state === "held" && !arriving ? { ...record, state: "exiting" } : record;
  });
}

/** Puts records in the order of the collection. What is no longer in it stays after its neighbor. */
function sortRecords<Item>(
  records: readonly ListRecord<Item>[],
  collection: readonly Item[],
  getKey: (item: Item) => Key,
): ListRecord<Item>[] {
  const ranks = new Map(collection.map((item, index) => [serializeKey(getKey(item)), index]));
  let rank = -1;

  return records
    .map((record) => {
      rank = ranks.get(record.id) ?? rank;

      return { rank, record };
    })
    .sort((first, second) => first.rank - second.rank)
    .map(({ record }) => record);
}

function reconcileRecords<Item>(
  current: readonly ListRecord<Item>[],
  items: readonly Item[],
  getKey: (item: Item) => Key,
  collection: readonly Item[] | undefined,
): ListRecord<Item>[] {
  const currentById = new Map(current.map((record) => [record.id, record]));
  const currentIds = current
    .filter(({ state }) => state !== "exiting" && state !== "held")
    .map(({ id }) => id);
  const nextIds = new Set<string>();
  const nextItems = items.map((item) => {
    const key = getKey(item);
    const id = serializeKey(key);

    if (nextIds.has(id)) {
      throw new Error(`StaggeredList received a duplicate key: ${String(key)}`);
    }

    nextIds.add(id);

    return { id, item, key };
  });
  // New objects with the same keys, such as from an inline map, do not count as a change.
  const changed =
    nextItems.length !== currentIds.length ||
    nextItems.some(({ id }, index) => id !== currentIds[index]);
  const nextRecords = nextItems.map((nextItem): ListRecord<Item> => {
    const state = currentById.get(nextItem.id)?.state;

    switch (state) {
      case undefined:
        return { ...nextItem, state: collection ? "entering" : "waiting" };
      case "exiting":
        return { ...nextItem, state: "entering" };
      case "held":
        return { ...nextItem, state: "present" };
      case "waiting":
        return { ...nextItem, state: changed ? "entering" : "waiting" };
      default:
        return { ...nextItem, state };
    }
  });

  current.forEach((record, index) => {
    // An item that was still waiting has not been seen, so it does not have to leave.
    if (nextIds.has(record.id) || record.state === "waiting") {
      return;
    }

    const held =
      collection && (record.state === "present" || (record.state === "held" && !changed));

    nextRecords.splice(Math.min(index, nextRecords.length), 0, {
      ...record,
      state: held ? "held" : "exiting",
    });
  });

  return settleRecords(collection ? sortRecords(nextRecords, collection, getKey) : nextRecords);
}

/** True for the same items in the same order, even if the array or the key function is a new one. */
function hasSameItems<Item>(
  items: readonly Item[],
  getKey: (item: Item) => Key,
  previousItems: readonly Item[],
  getPreviousKey: (item: Item) => Key,
): boolean {
  return (
    items.length === previousItems.length &&
    items.every(
      (item, index) => item === previousItems[index] && getKey(item) === getPreviousKey(item),
    )
  );
}

function resolveValue<TokenName extends string>(
  value: TokenName | number,
  tokens: Readonly<Record<TokenName, number>>,
): number {
  return typeof value === "number" ? value : tokens[value];
}

function resolveEasing(easing: StaggerEasing, tokens: EasingTokens): string {
  return Object.hasOwn(tokens, easing) ? tokens[easing as keyof EasingTokens] : easing;
}

function createBoundedDelay(
  count: number,
  interval: number,
  maxDelay: number,
  order: StaggerOrder,
  start: number,
) {
  const intervalCount = Math.max(count - 1, 1);
  const effectiveInterval = Math.min(Math.max(0, interval), Math.max(0, maxDelay) / intervalCount);

  return stagger(effectiveInterval, {
    from: order === "reverse" ? "last" : "first",
    start,
  });
}

function focusElement(element: HTMLElement) {
  const focusTarget = element.querySelector<HTMLElement>(focusableSelector) ?? element;

  focusTarget.focus({ preventScroll: true });
}

/** Calls back once, when the last of several animations has finished. */
function afterAll(count: number, callback: () => void) {
  let remaining = count;

  return () => {
    remaining -= 1;

    if (remaining === 0) {
      callback();
    }
  };
}

/** Whether an item is leaving, or still waiting without a place. */
function isAbsent(item: HTMLLIElement) {
  return item.dataset["state"] === "exiting" || item.style.display === "none";
}

function moveFocusFromExitingItem(root: ListElement, item: HTMLLIElement) {
  if (!item.contains(document.activeElement)) {
    return;
  }

  let nextItem = item.nextElementSibling;

  while (nextItem instanceof HTMLLIElement && isAbsent(nextItem)) {
    nextItem = nextItem.nextElementSibling;
  }

  if (nextItem instanceof HTMLLIElement) {
    focusElement(nextItem);
    return;
  }

  let previousItem = item.previousElementSibling;

  while (previousItem instanceof HTMLLIElement && isAbsent(previousItem)) {
    previousItem = previousItem.previousElementSibling;
  }

  if (previousItem instanceof HTMLLIElement) {
    focusElement(previousItem);
    return;
  }

  // Every item is leaving, so only the list itself can keep the focus.
  root.focus({ preventScroll: true });
}

function getAppearances(elements: ReadonlyMap<string, HTMLLIElement>) {
  const appearances = new Map<string, ItemAppearance>();

  elements.forEach((element, id) => {
    const { height, left, top, width } = element.getBoundingClientRect();

    // An item that is not displayed has no place to move from or to.
    if (width > 0 || height > 0) {
      appearances.set(id, { left, opacity: Number(element.style.opacity || 1), top });
    }
  });

  return appearances;
}

interface BeforeUpdateProps {
  readonly children: ReactNode;
  readonly onBeforeUpdate: () => void;
}

/** Calls back just before React changes the DOM. It is a class because hooks only run afterwards. */
class BeforeUpdate extends Component<BeforeUpdateProps> {
  override getSnapshotBeforeUpdate(): null {
    this.props.onBeforeUpdate();

    return null;
  }

  override componentDidUpdate(): void {
    // React warns if a component has the method above without this one.
  }

  override render(): ReactNode {
    return this.props.children;
  }
}

interface CollectionProps {
  /**
   * Everything the items are picked from, in order. New items then come in at their place in it
   * before the others leave, so one selection turns into the next by way of both.
   */
  readonly collection?: readonly unknown[] | undefined;
}

function StaggeredListImplementation(
  {
    as,
    children,
    collection,
    delay = 0,
    distance = "medium",
    duration = "normal",
    easing = "enter",
    exitDuration = "fast",
    exitEasing = "exit",
    getKey,
    interval = "normal",
    items,
    maxDelay = "slow",
    order = "forward",
    preset = "fade-rise",
    reorderEasing = "move",
    ...elementProps
  }: StaggeredListProps<unknown, StaggeredListTagName> & CollectionProps,
  forwardedRef: ForwardedRef<ListElement>,
) {
  const hostTag = as ?? "ul";
  const { reducedMotion, tokens } = useMotionConfig();
  const [records, setRecords] = useState(() => createRecords(items, getKey));
  const syncedItemsRef = useRef(items);
  const syncedGetKeyRef = useRef(getKey);
  const rootRef = useRef<ListElement>(null);
  const itemElementsRef = useRef(new Map<string, HTMLLIElement>());
  const appearancesRef = useRef<ReadonlyMap<string, ItemAppearance>>(new Map());
  const reconcilingRef = useRef(false);

  // Measured right before each change, so scrolling or resizing in between never counts as a move.
  const rememberAppearances = useCallback(() => {
    // New items take two updates in a row. Only the first still sees what was on screen.
    if (!reconcilingRef.current) {
      appearancesRef.current = getAppearances(itemElementsRef.current);
    }

    reconcilingRef.current = false;
  }, []);

  useLayoutEffect(() => {
    const unchanged = hasSameItems(items, getKey, syncedItemsRef.current, syncedGetKeyRef.current);
    syncedItemsRef.current = items;
    syncedGetKeyRef.current = getKey;

    // New records restart any motion in progress, so a parent's re-render keeps the current ones.
    if (!unchanged) {
      reconcilingRef.current = true;
      setRecords((current) => reconcileRecords(current, items, getKey, collection));
    }
  }, [collection, getKey, items]);

  useLayoutEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return undefined;
    }

    const scope = createScope({ root });

    const currentAppearances = getAppearances(itemElementsRef.current);
    const entering: ItemMotion[] = [];
    const exiting: ItemMotion[] = [];
    const moving: ItemMotion[] = [];

    records.forEach((record) => {
      const element = itemElementsRef.current.get(record.id);

      if (!element) {
        return;
      }

      // Set here because React 18 ignores an `inert` prop.
      const leaving = record.state === "exiting" || record.state === "held";
      element.toggleAttribute("inert", leaving);

      if (leaving) {
        moveFocusFromExitingItem(root, element);
      }

      const current = currentAppearances.get(record.id);
      const previous = appearancesRef.current.get(record.id);
      const deltaX = current && previous ? previous.left - current.left : 0;
      const deltaY = current && previous ? previous.top - current.top : 0;
      const moved = deltaX !== 0 || deltaY !== 0;
      const opacity = previous?.opacity ?? (record.state === "entering" ? 0 : 1);
      const interrupted = record.state === "entering" ? opacity > 0 : opacity < 1 || moved;
      const motion = { deltaX, deltaY, element, id: record.id, interrupted, opacity };

      if (record.state === "entering") {
        entering.push(motion);
      } else if (record.state === "exiting") {
        exiting.push(motion);
      } else if (record.state !== "waiting" && moved) {
        moving.push(motion);
      }
    });

    const finishEntering = () => {
      const enteringIds = new Set(entering.map(({ id }) => id));
      setRecords((current) =>
        settleRecords(
          current.map((record) =>
            enteringIds.has(record.id) && record.state === "entering"
              ? { ...record, state: "present" }
              : record,
          ),
        ),
      );
    };
    const finishExiting = () => {
      const exitingIds = new Set(exiting.map(({ id }) => id));
      setRecords((current) =>
        settleRecords(
          current.filter((record) => !(exitingIds.has(record.id) && record.state === "exiting")),
        ),
      );
    };

    if (reducedMotion) {
      if (entering.length > 0) {
        finishEntering();
      }

      if (exiting.length > 0) {
        finishExiting();
      }

      return () => {
        scope.revert();
      };
    }

    const resolvedDistance = resolveValue(distance, tokens.distance);
    const resolvedDuration = resolveValue(duration, tokens.duration);
    const resolvedExitDuration = resolveValue(exitDuration, tokens.duration);
    const resolvedInterval = resolveValue(interval, tokens.stagger);
    const resolvedMaxDelay = resolveValue(maxDelay, tokens.duration);
    const resolvedEasing = resolveEasing(easing, tokens.easing);
    const resolvedExitEasing = resolveEasing(exitEasing, tokens.easing);
    const resolvedReorderEasing = resolveEasing(reorderEasing, tokens.easing);

    // What was interrupted does not wait its turn again. It counts on its own, the rest together.
    const startingToEnter = entering.filter(({ interrupted }) => !interrupted);
    const startingToExit = exiting.filter(({ interrupted }) => !interrupted);
    const completeEntering = afterAll(
      entering.length - startingToEnter.length + Math.min(startingToEnter.length, 1),
      finishEntering,
    );
    const completeExiting = afterAll(
      exiting.length - startingToExit.length + Math.min(startingToExit.length, 1),
      finishExiting,
    );

    if (startingToEnter.length > 0) {
      scope.add(() => {
        animate(
          startingToEnter.map(({ element }) => element),
          {
            delay: createBoundedDelay(
              startingToEnter.length,
              resolvedInterval,
              resolvedMaxDelay,
              order,
              delay,
            ),
            duration: resolvedDuration,
            ease: resolvedEasing,
            onComplete: completeEntering,
            ...(preset === "rise" ? {} : { opacity: [0, 1] }),
            ...(preset === "fade" ? {} : { y: [resolvedDistance, 0] }),
          },
        );
      });
    }

    entering.forEach(({ deltaX, deltaY, element, interrupted, opacity }) => {
      if (!interrupted) {
        return;
      }

      scope.add(() => {
        animate(element, {
          duration: resolvedDuration,
          // It may have a way to go, so it sets off as gently as the items that move.
          ease: resolvedReorderEasing,
          onComplete: completeEntering,
          ...(preset === "rise" ? {} : { opacity: [opacity, 1] }),
          x: [deltaX, 0],
          y: [deltaY, 0],
        });
      });
    });

    if (startingToExit.length > 0) {
      scope.add(() => {
        animate(
          startingToExit.map(({ element }) => element),
          {
            delay: createBoundedDelay(
              startingToExit.length,
              resolvedInterval,
              resolvedMaxDelay,
              order,
              0,
            ),
            duration: resolvedExitDuration,
            ease: resolvedExitEasing,
            onComplete: completeExiting,
            ...(preset === "rise" ? {} : { opacity: [1, 0] }),
            ...(preset === "fade" ? {} : { y: [0, -resolvedDistance] }),
          },
        );
      });
    }

    exiting.forEach(({ deltaX, deltaY, element, interrupted, opacity }) => {
      if (!interrupted) {
        return;
      }

      scope.add(() => {
        animate(element, {
          // Only what is left of it, so that one change after another cannot keep it from leaving.
          duration: resolvedExitDuration * opacity,
          ease: resolvedExitEasing,
          onComplete: completeExiting,
          ...(preset === "rise" ? {} : { opacity: [opacity, 0] }),
          x: [deltaX, deltaX],
          y: [deltaY, preset === "fade" ? deltaY : deltaY - resolvedDistance],
        });
      });
    });

    moving.forEach(({ deltaX, deltaY, element }) => {
      scope.add(() => {
        animate(element, {
          duration: resolvedDuration,
          ease: resolvedReorderEasing,
          x: [deltaX, 0],
          y: [deltaY, 0],
        });
      });
    });

    return () => {
      scope.revert();
    };
  }, [
    delay,
    distance,
    duration,
    easing,
    exitDuration,
    exitEasing,
    hostTag,
    interval,
    maxDelay,
    order,
    preset,
    records,
    reducedMotion,
    reorderEasing,
    tokens,
  ]);

  const mergedRef = useCallback(
    (element: ListElement | null) => {
      rootRef.current = element;
      assignRef(forwardedRef, element);
    },
    [forwardedRef],
  );
  const setItemElement = useCallback((id: string, element: HTMLLIElement | null) => {
    if (element) {
      itemElementsRef.current.set(id, element);
    } else {
      itemElementsRef.current.delete(id);
    }
  }, []);

  // Each callback ref runs after commit and never reads `itemElementsRef` during render.
  // eslint-disable-next-line react-hooks/refs
  const listItems = records.map((record) => {
    const waiting = record.state === "waiting";
    const state = waiting ? "entering" : record.state === "held" ? "exiting" : record.state;
    const itemProps = {
      "aria-hidden": state === "exiting" ? "true" : undefined,
      "data-easecraft-list-item": "",
      "data-state": state,
      key: record.id,
      ref: (element: HTMLLIElement | null) => {
        setItemElement(record.id, element);
      },
      style: waiting ? { display: "none" } : undefined,
      tabIndex: -1,
    };

    return createElement("li", itemProps, children(record.item, state));
  });
  const hostProps = {
    ...elementProps,
    ref: mergedRef,
    tabIndex: elementProps.tabIndex ?? -1,
  };

  return (
    <BeforeUpdate onBeforeUpdate={rememberAppearances}>
      {createElement(
        hostTag,
        // `hostTag` is restricted to intrinsic list elements, never function components.
        // eslint-disable-next-line react-hooks/refs
        hostProps,
        listItems,
      )}
    </BeforeUpdate>
  );
}

const ForwardedStaggeredList = forwardRef(StaggeredListImplementation);
ForwardedStaggeredList.displayName = "StaggeredList";

export const StaggeredList = ForwardedStaggeredList as StaggeredListComponent;

/** The same list, for FilterGrid. */
export const StaggeredCollection = ForwardedStaggeredList as <Item>(
  props: StaggeredListProps<Item> & { readonly collection: readonly Item[] },
) => ReactElement | null;
