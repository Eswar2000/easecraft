---
name: easecraft-visual-qa
description: Verify Easecraft interfaces and motion behavior across responsive layouts, accessibility, reduced motion, browsers, and delivery modes.
---

# Easecraft Visual QA

## When to use

Use when validating a docs, component, composition, or motion change. Pair automated tests with real-browser checks for UI behavior; screenshots alone do not establish accessibility or functional correctness.

## Check the actual experience

- Inspect at narrow mobile, tablet, and wide desktop sizes. Check for clipped controls/code, unreadable tables, overflow, unreachable actions, and changes in hierarchy. Test the actual docs breakpoints and long or localized content where relevant.
- Operate with keyboard only: verify logical tab order, visible focus, expected arrow/Home/End behavior, disabled-item handling, Escape behavior, and focus restoration after dialogs or exits.
- Check semantic HTML and accessible names, labels, relationships, live-region timing, and announcements. Confirm state is not conveyed only by color or motion.
- Test the operating-system reduced-motion preference with the default `"system"` mode, plus explicit overrides and the docs preview toggle where provided. Ensure state/content is immediately understandable and playback completion remains correct.
- Exercise repeated state changes and interruptions, unmount/cleanup, Strict Mode setup cycles, and server-rendered initial output for animation changes.
- Check high-contrast text, focus indicators, selected/disabled/error states, and keyboard reachability in the actual rendered UI.
- Watch for console errors, failed requests, hydration warnings, layout shifts, and avoidable long-running animation or layout work.
- For compositions, verify the same workflow with package and copy-source delivery, not just the docs implementation.

## Validation workflow

1. Run focused package tests and typechecks for the changed area; run docs tests for documentation behavior.
2. Run the app and inspect the affected route in a real browser. Use the installed [webapp-testing](../webapp-testing/SKILL.md) skill when browser verification is needed and available.
3. Record the route, viewport, preference/state, and observed result for any manual check. Fix functional or accessibility failures before treating a visual polish pass as complete.
4. If browser automation is unavailable, state that explicitly and report the automated checks actually run; do not claim browser validation based only on unit tests.

Useful repository checks include `pnpm --filter easecraft test`, `pnpm --filter easecraft-registry test`, `pnpm --filter easecraft-docs test`, and the matching package `typecheck` scripts. For changes spanning workspace packages, use the root `pnpm test`, `pnpm typecheck`, or `pnpm build` as appropriate.

## Practical example

For a dialog motion change, verify keyboard entry and focus trapping, Escape dismissal, focus restoration after the retained exit, system reduced motion, repeated open/close interruption, and cleanup on unmount. Check the real dialog at mobile and desktop widths; passing an animation snapshot alone is insufficient.

## Related skills

[web-design-guidelines](../web-design-guidelines/SKILL.md) provides general interface checks; [webapp-testing](../webapp-testing/SKILL.md) provides real-browser testing; [easecraft-motion-engineering](../easecraft-motion-engineering/SKILL.md) defines the Anime.js lifecycle that QA must protect. This skill turns those concerns into an Easecraft-specific verification pass.

## Project references

- [ADR 0002: Anime.js lifecycle and reduced motion](../../../docs/adr/0002-centralize-anime-lifecycle-management.md)
- [ADR 0003: runtime styling ownership](../../../docs/adr/0003-keep-runtime-styling-consumer-owned.md)
- [ADR 0004: package and copy-source delivery](../../../docs/adr/0004-support-package-and-copy-source-delivery.md)
- [Motion provider](../../../packages/react/src/motion-provider.tsx)
- [Component integration-test example](../../../packages/react/src/animated-tabs.integration.test.tsx)
- [Composition dual-mode compile tests](../../../packages/registry/src/composition-compile.test.ts)
- [Docs responsive and reduced-motion styles](../../../apps/docs/app/globals.css)
- [Playground persistence tests](../../../apps/docs/app/playground/playground-persistence.test.ts)
