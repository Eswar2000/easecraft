---
"easecraft": patch
"easecraft-registry": patch
---

Let motion run on when `MotionProvider` gets the same `tokens` in a new object, as it does on every render when they are written inline. Before, everything inside it started over each time its parent rendered.
