---
"easecraft": patch
"easecraft-registry": patch
---

Make the change from one filter to another in `FilterGrid` as smooth as the one from all items. New items come in at their place first, then those that no longer match leave, and then the rest close up. In a `StaggeredList`, new items come in once those that leave have gone. Before, both happened at the same time, so that items came in twice, flashed and jumped. Motion that is interrupted now goes on from where it is instead of starting over.
