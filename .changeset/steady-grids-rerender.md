---
"easecraft": patch
"easecraft-registry": patch
---

Let `StaggeredList` and `FilterGrid` motion run on when a parent re-renders with the same items. A new array, new filters, or an inline `getKey` no longer restarts it.
