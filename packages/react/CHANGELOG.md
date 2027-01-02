# easecraft

## 0.2.0

### Minor Changes

- 5b81ee9: Add the `Timeline` foundation and `useTimeline` hook with named steps, scoped cleanup, playback controls, and reduced-motion completion.

### Patch Changes

- 0ce8cad: Scroll a `MotionDialog` that is taller than the window to its `initialFocusRef` element when it opens, so the focused control is in view.
- 162c413: Ask to close a `MotionDialog` only once. Before, `onOpenChange(false)` was called again when someone pressed Escape or the close button while the dialog was already closing. A dialog or backdrop with an `opacity` in its style props now also fades all the way in to it, instead of skipping most of its entrance or jumping at the end.
- bd93af3: Make the change from one filter to another in `FilterGrid` as smooth as the one from all items. New items come in at their place first, then those that no longer match leave, and then the rest close up. In a `StaggeredList`, new items come in once those that leave have gone. Before, both happened at the same time, so that items came in twice, flashed and jumped. Motion that is interrupted now goes on from where it is instead of starting over.
- 15a8536: Let `NumberTicker`, `Stagger` and `Timeline` run on when only their `onComplete` is a new function, as it is on every render when it is written inline. Before, `Stagger` and `Timeline` played again each time their parent rendered, and a callback that stored something new was called over and over. An inline `formatOptions` no longer restarts a `NumberTicker` either.
- 15a8536: Let motion run on when `MotionProvider` gets the same `tokens` in a new object, as it does on every render when they are written inline. Before, everything inside it started over each time its parent rendered.
- f8f1782: Move the focus to the list itself when the last item of a `StaggeredList` or `FilterGrid` leaves with the focus in it. Before, the focus was lost to the page.
- 0ce8cad: Keep the keyboard out of `StaggeredList` and `FilterGrid` items that are leaving, and out of `AnimatedAccordion` panels that are closing, in React 18 as well. React 18 also no longer logs a warning about `inert`.
- ee2b95b: Give every `AnimatedTabs` tab a uniquely linked panel, including disabled tabs and tabs with empty or punctuation-containing values. Inactive panels stay hidden and only the selected panel renders its content.
- 0ce8cad: Start moves in `StaggeredList` and `FilterGrid` from where items are on screen at that moment. Items no longer jump when the page or a panel scrolled since the last change, for example in a fixed or sticky sidebar, and a move that is interrupted continues from where it was.
- 162c413: Start `Motion`, `NumberTicker`, `ScrollReveal`, `Stagger`, `TextReveal` and `Timeline` before the browser paints. Before, they could show their final state for a single frame when a timer or a request brought them in. `useAnime` and `useTimeline` now run their setup at that moment as well.
- 15a8536: Open and close `AnimatedAccordion` panels without a jump on pages that keep the default margins of headings and paragraphs. The margins around and inside a panel are now part of its motion. At rest, everything looks the same as before.
- bfd545c: Wait for `ScrollReveal` to intersect and reach the configured visibility ratio, including on initial observation and repeat visits. Ignore stale observer notifications and keep reduced-motion content visible during hydration.
- f8f1782: Show `ScrollReveal` content at once when it gets the focus, and never hide it while it has it. Before, the focus could move to something on screen that was still waiting, and stay invisible.
- ba8af2a: Let `StaggeredList` and `FilterGrid` motion run on when a parent re-renders with the same items. A new array, new filters, or an inline `getKey` no longer restarts it.
- b690722: Show `TextReveal` text immediately without splitting or fading under reduced motion. Notify `onComplete` in a microtask so discarded or unmounted reveals do not fire it, and avoid restarting a reveal when only its callback changes.

  Restore the forward endpoint when `play()` follows `reverse()` on a reduced-motion timeline.

- ed49859: Let every `ToastStack` entrance and exit run through once. A notification that arrives while others are still moving no longer restarts them.
- 15a8536: Let the Tab key lead to the selected tab of `AnimatedTabs` when none of them has the focus. Before, it led to the one that had the focus last, even if another one had been selected since.
- e2bbbf6: Separate the title, description, and action of a `ToastStack` notification when it is announced, so a screen reader no longer runs their words together.
- 15a8536: Let `ToastStack` notifications go on from where they are when others arrive or leave while they move. Before, they jumped to their place, and one that was closed while it still came in flashed. New ones now come in below those that are still on their way, instead of on top of them.
- e2bbbf6: Keep `ToastStack` notifications in place when the page scrolls between two updates. A fixed stack, which is the default, no longer jumps by the scrolled distance.
- e2bbbf6: Let `ToastStack` notifications time out again after one is closed or swiped away by hand. Closing one with the mouse no longer pauses the others until the next click elsewhere, and closing the last one no longer keeps the next on screen. Keyboard focus in the stack still pauses it, and stays there when the app removes the notification that has it.
- f8f1782: Keep waiting `ScrollReveal` content within reach of the keyboard and screen readers with `preset="rise"` as well. It is now transparent until it comes in, like the other presets, instead of hidden.
- a0f8d79: Keep the letters of each word together when `TextReveal` uses `split="characters"`, so lines break between words instead of in the middle of one.

## 0.1.0

### Minor Changes

- 612878f: Prepare the initial public Easecraft release with semantic motion tokens, accessible React motion components, typed registry metadata, copy-source plans, and composition exports.

### Patch Changes

- Updated dependencies [612878f]
  - easecraft-tokens@0.1.0
