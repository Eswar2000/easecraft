---
"easecraft": patch
---

Show `TextReveal` text immediately without splitting or fading under reduced motion. Notify `onComplete` in a microtask so discarded or unmounted reveals do not fire it, and avoid restarting a reveal when only its callback changes.

Restore the forward endpoint when `play()` follows `reverse()` on a reduced-motion timeline.
