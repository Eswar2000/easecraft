---
name: easecraft-motion-engineering
description: Implement motion in Easecraft with Anime.js 4 while preserving the shared React lifecycle, interruption, cleanup, SSR, and reduced-motion contracts.
---

# Easecraft Motion Engineering

## When to use

Use for Anime.js animation, motion primitives, timeline orchestration, or animation-related component behavior in the Easecraft runtime.

## Non-negotiable engine and lifecycle

- Anime.js 4 is the runtime engine. Do not migrate to GSAP or add another animation engine.
- Use `useAnime` for scoped individual animations and `useTimeline` for ordered timelines. These are the React-to-Anime lifecycle boundaries described by [ADR 0002](../../../docs/adr/0002-centralize-anime-lifecycle-management.md).
- Create animations only after the root element exists in an effect. Keep selectors and mutations inside the hook's root scope; clean up with scope reversion and any component-specific cleanup.
- Stabilize setup callbacks when appropriate. Understand that setup, tokens, and reduced-motion changes rebuild the scope.
- Keep the timeline API constrained to the existing builder and controls. Do not expose an internal Anime.js timeline or create parallel lifecycle machinery in a component.
- Preserve deterministic server rendering and Strict Mode setup/cleanup behavior. Animation is client enhancement, not a prerequisite for meaningful content or state.

## Motion behavior

- Respect `prefers-reduced-motion` by default through the existing `MotionProvider` mode `"system"`. Support the existing `"always"` and `"never"` overrides without silently overriding user or system choices.
- Reduced motion must preserve the semantic end state; autoplay and playback controls resolve immediately rather than running spatial transitions. Keep content, focus, and completion semantics correct without waiting for animation frames.
- Preserve interruption, exit retention, and completion logic owned by components such as dialogs, accordions, and toast stacks. Do not replace established state machines with competing animations.
- Resolve timing, distance, easing, and stagger from `easecraft-tokens` unless a documented component API accepts an explicit value. Do not place visual-theme styling in motion tokens.
- Prefer transform/opacity for non-layout transitions, batch DOM reads and writes, and avoid continuous or unnecessary work. Intrinsic-size and layout motion should remain purposeful and tested.

## Practical example

For a new reveal effect, use `useAnime` with the component root and resolved tokens, keep the static content visible in SSR, and make the reduced-motion branch reach the same visible final state immediately. Do not initialize Anime.js during render or query globally for targets.

## Related skills

The installed [GSAP React](../gsap-react/SKILL.md), [GSAP core](../gsap-core/SKILL.md), [GSAP timeline](../gsap-timeline/SKILL.md), and [GSAP performance](../gsap-performance/SKILL.md) skills may inform transferable ideas such as cleanup, sequencing, and transform performance. They do not change the required Anime.js 4 engine or Easecraft lifecycle API.

## Project references

- [ADR 0002: centralized Anime.js lifecycle](../../../docs/adr/0002-centralize-anime-lifecycle-management.md)
- [Motion provider and system preference subscription](../../../packages/react/src/motion-provider.tsx)
- [Scoped animation hook](../../../packages/react/src/use-anime.ts)
- [Timeline hook and controls](../../../packages/react/src/use-timeline.ts)
- [Motion tokens](../../../packages/tokens/src/index.ts)
- [Timeline tests](../../../packages/react/src/timeline.integration.test.tsx)
