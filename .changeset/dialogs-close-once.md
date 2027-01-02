---
"easecraft": patch
"easecraft-registry": patch
---

Ask to close a `MotionDialog` only once. Before, `onOpenChange(false)` was called again when someone pressed Escape or the close button while the dialog was already closing. A dialog or backdrop with an `opacity` in its style props now also fades all the way in to it, instead of skipping most of its entrance or jumping at the end.
