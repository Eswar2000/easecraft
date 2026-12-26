# easecraft-registry

## 0.1.1

### Patch Changes

- ee6d891: Isolate onboarding content by step ID so unrelated form controls cannot inherit one another's values when a panel is reused. Keep draft values in the parent to preserve edits when revisiting a step.
- ee2b95b: Give every `AnimatedTabs` tab a uniquely linked panel, including disabled tabs and tabs with empty or punctuation-containing values. Inactive panels stay hidden and only the selected panel renders its content.
- bfd545c: Wait for `ScrollReveal` to intersect and reach the configured visibility ratio, including on initial observation and repeat visits. Ignore stale observer notifications and keep reduced-motion content visible during hydration.

## 0.1.0

### Minor Changes

- 612878f: Prepare the initial public Easecraft release with semantic motion tokens, accessible React motion components, typed registry metadata, copy-source plans, and composition exports.
