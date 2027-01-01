---
"easecraft": patch
"easecraft-registry": patch
---

Keep the keyboard out of `StaggeredList` and `FilterGrid` items that are leaving, and out of `AnimatedAccordion` panels that are closing, in React 18 as well. React 18 also no longer logs a warning about `inert`.
