---
"easecraft": patch
"easecraft-registry": patch
---

Let `ToastStack` notifications time out again after one is closed or swiped away by hand. Closing one with the mouse no longer pauses the others until the next click elsewhere, and closing the last one no longer keeps the next on screen. Keyboard focus in the stack still pauses it, and stays there when the app removes the notification that has it.
