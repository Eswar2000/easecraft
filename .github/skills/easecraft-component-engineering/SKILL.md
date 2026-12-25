---
name: easecraft-component-engineering
description: Build and improve Easecraft React runtime components while preserving public APIs, accessibility, styling ownership, and React 18 and 19 compatibility.
---

# Easecraft Component Engineering

## When to use

Use when changing a public component, primitive, hook, type, or runtime test in `packages/react`. Improve an existing capability before proposing a new high-level component.

## Architecture and public contract

- Keep the three public packages independent and preserve the dependency direction `easecraft-registry -> easecraft -> easecraft-tokens`. The runtime package owns React behavior and Anime.js integration; it must not import docs or registry code. See [ADR 0001](../../../docs/adr/0001-separate-public-package-boundaries.md).
- The runtime supports React `>=18.2.0 <20.0.0`. Do not rely on React 19-only APIs or assume React 19 ref behavior; retain the existing compatibility approach in public component signatures.
- Preserve existing exports and prop behavior. If an API change is necessary, justify it, update dependent callers and docs, and address migration implications.
- Follow the strict shared TypeScript settings, including `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, and no implicit `any`. Prefer explicit exported prop and state types; keep public types in sync with `packages/react/src/index.ts`.
- Runtime styling belongs to consumers. Do not import global CSS, Tailwind, a mandatory theme, or docs styles. Preserve `className`, slot class, `style`, stable `data-easecraft-*`, and documented CSS-variable customization points. See [ADR 0003](../../../docs/adr/0003-keep-runtime-styling-consumer-owned.md).

## Implementation and behavior

- Start from an existing component with similar semantics and state rather than introducing a parallel abstraction.
- Use semantic HTML and native controls where appropriate. Treat keyboard behavior, focus transfer/restoration, disabled states, announcements, and reduced motion as functional requirements.
- Preserve deterministic server output; keep browser-only work in effects and provide a meaningful non-animated/server-rendered state.
- Keep component-owned interruption and presence behavior intact while delegating Anime.js setup and cleanup to the shared hooks. See [easecraft-motion-engineering](../easecraft-motion-engineering/SKILL.md).
- Ensure classes, inline structural defaults, and data attributes remain overridable as the public styling API allows.

## Tests and changes

- Add focused unit tests for introduced behavior and integration coverage when effects, focus, browser APIs, or Anime.js lifecycle are involved. Follow nearby `*.test.tsx` and `*.integration.test.tsx` patterns.
- Cover keyboard and focus outcomes, controlled/uncontrolled state where relevant, reduced-motion behavior, cleanup/unmount, and Strict Mode-sensitive paths as applicable.
- Validate the smallest relevant package checks: `pnpm --filter easecraft test`, `pnpm --filter easecraft typecheck`, and `pnpm --filter easecraft lint`.
- If changing shared exports or a released package contract, assess registry and docs consumers and the release/version implications; docs deployment and npm release are separate.

## Practical example

When improving tabs, extend the existing `AnimatedTabs` contract and its roving-focus and activation behavior instead of creating a second tabs component. Preserve its prop types, DOM semantics, class/data hooks, and React 18-compatible ref behavior; add a targeted test for the changed keyboard or motion case.

## Related skills

[building-components](../building-components/SKILL.md) covers general accessibility and component patterns; [vercel-react-best-practices](../vercel-react-best-practices/SKILL.md) covers React performance; [vercel-composition-patterns](../vercel-composition-patterns/SKILL.md) covers composable API design. Use those as complementary guidance, not as permission to change Easecraft's runtime ownership, React support range, or public contract.

## Project references

- [ADR 0001: package boundaries](../../../docs/adr/0001-separate-public-package-boundaries.md)
- [ADR 0002: Anime.js lifecycle](../../../docs/adr/0002-centralize-anime-lifecycle-management.md)
- [ADR 0003: runtime styling](../../../docs/adr/0003-keep-runtime-styling-consumer-owned.md)
- [Runtime exports](../../../packages/react/src/index.ts)
- [Animated tabs implementation](../../../packages/react/src/animated-tabs.tsx)
- [Animated tabs integration test](../../../packages/react/src/animated-tabs.integration.test.tsx)
- [Strict TypeScript settings](../../../packages/typescript-config/base.json)
