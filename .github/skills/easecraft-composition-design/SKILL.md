---
name: easecraft-composition-design
description: Create adoptable Easecraft workflows from existing components with matching package and copy-source implementations.
---

# Easecraft Composition Design

## When to use

Use when building or changing a registry composition: a realistic workflow that combines existing Easecraft components, rather than a new primitive or a docs-only mockup.

## Design from existing foundations

- Compose existing runtime capabilities first. Check `packages/registry/src/components.ts` and the existing composition entries before proposing another component.
- Choose a real developer problem and provide usable, representative data, state transitions, and content. A composition should make sense in a consumer application, not only in its documentation preview.
- Keep the workflow's semantic structure, keyboard model, focus management, announcements, and reduced-motion behavior explicit. Record supported accessibility and motion behavior in the composition metadata.
- Keep visual presentation consumer-adoptable: rely on documented runtime styling hooks and composition-level class customization, not on docs-only CSS, global styles, or a mandatory theme.

## Preserve both delivery adapters

- Treat `package` and `copy-source` as first-class supported delivery modes; neither is a fallback or disposable duplicate. Follow [ADR 0004](../../../docs/adr/0004-support-package-and-copy-source-delivery.md).
- Keep shared workflow logic in a composition `*-core.tsx` factory when the existing pattern fits. Provide a `.package.tsx` adapter that imports public components from `easecraft`, and a `.copy.tsx` adapter that imports the corresponding copied component source.
- Keep component dependencies, source paths, destinations, roles, and package/copy file lists aligned in `composition-manifests.ts`. Do not hand-roll install commands or dependency graphs in the composition or docs page.
- Use deterministic, safe relative destination paths. Preserve dependency resolution, deduplication, and collision validation in the registry install-plan helpers.
- Ensure both adapters compile and their interaction is tested. A package-only preview does not validate copy-source adoption.

## Practical example

`command-palette` shares its workflow in `command-palette-core.tsx`, then injects `MotionDialog` from either the public package or copied source through paired adapters. Follow this model when it matches the feature; keep the core's public props and focus behavior usable without the docs site.

## Tests and related skills

Use [vercel-composition-patterns](../vercel-composition-patterns/SKILL.md) for general React composition techniques and [building-components](../building-components/SKILL.md) for accessibility patterns, while preserving Easecraft's adapter and manifest contracts. Run the registry tests, especially the package/copy compile checks in `packages/registry/src/composition-compile.test.ts`.

## Project references

- [ADR 0001: public package boundaries](../../../docs/adr/0001-separate-public-package-boundaries.md)
- [ADR 0004: package and copy-source delivery](../../../docs/adr/0004-support-package-and-copy-source-delivery.md)
- [Composition metadata](../../../packages/registry/src/compositions.ts)
- [Composition manifests](../../../packages/registry/src/composition-manifests.ts)
- [Install-plan resolver](../../../packages/registry/src/install-plan.ts)
- [Shared command-palette core](../../../packages/registry/source/compositions/command-palette-core.tsx)
- [Package adapter](../../../packages/registry/source/compositions/command-palette.package.tsx)
- [Copy-source adapter](../../../packages/registry/source/compositions/command-palette.copy.tsx)
- [Dual-mode compilation tests](../../../packages/registry/src/composition-compile.test.ts)
