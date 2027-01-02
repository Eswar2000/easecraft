---
"easecraft": patch
"easecraft-registry": patch
---

Start `Motion`, `NumberTicker`, `ScrollReveal`, `Stagger`, `TextReveal` and `Timeline` before the browser paints. Before, they could show their final state for a single frame when a timer or a request brought them in. `useAnime` and `useTimeline` now run their setup at that moment as well.
