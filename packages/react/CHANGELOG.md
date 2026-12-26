# easecraft

## 0.2.0

### Minor Changes

- 5b81ee9: Add the `Timeline` foundation and `useTimeline` hook with named steps, scoped cleanup, playback controls, and reduced-motion completion.

### Patch Changes

- ee2b95b: Give every `AnimatedTabs` tab a uniquely linked panel, including disabled tabs and tabs with empty or punctuation-containing values. Inactive panels stay hidden and only the selected panel renders its content.
- bfd545c: Wait for `ScrollReveal` to intersect and reach the configured visibility ratio, including on initial observation and repeat visits. Ignore stale observer notifications and keep reduced-motion content visible during hydration.
- b690722: Show `TextReveal` text immediately without splitting or fading under reduced motion. Notify `onComplete` in a microtask so discarded or unmounted reveals do not fire it, and avoid restarting a reveal when only its callback changes.

  Restore the forward endpoint when `play()` follows `reverse()` on a reduced-motion timeline.

## 0.1.0

### Minor Changes

- 612878f: Prepare the initial public Easecraft release with semantic motion tokens, accessible React motion components, typed registry metadata, copy-source plans, and composition exports.

### Patch Changes

- Updated dependencies [612878f]
  - easecraft-tokens@0.1.0
