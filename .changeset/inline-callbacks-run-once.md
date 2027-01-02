---
"easecraft": patch
"easecraft-registry": patch
---

Let `NumberTicker`, `Stagger` and `Timeline` run on when only their `onComplete` is a new function, as it is on every render when it is written inline. Before, `Stagger` and `Timeline` played again each time their parent rendered, and a callback that stored something new was called over and over. An inline `formatOptions` no longer restarts a `NumberTicker` either.
