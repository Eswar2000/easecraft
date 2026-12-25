---
name: easecraft-design-system
description: Define or refine the visual language of Easecraft documentation and registry previews without coupling it to runtime styling.
---

# Easecraft Design System

## When to use

Use when designing or changing documentation pages, registry previews, playground surfaces, or the documentation's visual tokens. This skill governs the Next.js docs and its examples, not the public `easecraft` runtime.

## Ownership boundary

- Keep documentation visual tokens in `apps/docs`; keep `easecraft-tokens` framework-independent and motion-only.
- Do not add runtime global CSS, Tailwind requirements, a mandatory theme, or a docs styling dependency to the React package.
- Keep runtime styling customizable through its existing `className`, slot, `style`, `data-easecraft-*`, and CSS custom-property contracts. Follow [ADR 0003](../../../docs/adr/0003-keep-runtime-styling-consumer-owned.md).
- Do not confuse the runtime motion tokens in [`packages/tokens/src/index.ts`](../../../packages/tokens/src/index.ts) with visual design tokens.

## Existing visual language

The current docs use an editorial, high-contrast palette in [`apps/docs/app/globals.css`](../../../apps/docs/app/globals.css): ink `#171715`, paper `#f5f5f0`, white panels, muted gray, a neutral divider, and signal red, cyan, and yellow accents. Typography is Bricolage Grotesque for display, Source Sans 3 for body text, and IBM Plex Mono for labels and code. Preserve and refine this language rather than replacing it with a generic component-library theme.

When extending the visual system:

- Name tokens by semantic role (page, surface, text, muted text, border, accent, focus), not by one component or a raw color.
- Keep documentation-only tokens and any light/dark or contrast variants scoped to the docs application. The root layout currently declares a light color scheme; do not imply a full theme switcher exists.
- Reuse consistent spacing, type scale, radii, and elevation from the existing pages. If a repeated value has no shared token yet, consolidate it in docs styles; do not present it as a public runtime token.
- Use accent colors to communicate hierarchy or state, not as substitutes for readable text contrast.
- Make hover, active, disabled, selected, error, and keyboard-focus states distinguishable without relying on color alone.
- Preserve visible focus indicators and test real text/background combinations for contrast.

## Practical example

For a new registry card, use the docs' semantic ink/paper/surface roles, the existing display/body/mono type roles, and a clear focus-visible treatment. Do not add a global stylesheet import to `easecraft` to make the card or its copied component look correct.

## Related skills

Use [building-components](../building-components/SKILL.md) for general component construction and [impeccable](../impeccable/SKILL.md) or [ui-ux-pro-max](../ui-ux-pro-max/SKILL.md) for broader visual exploration. Apply this skill's docs/runtime boundary and existing Easecraft visual direction when their general suggestions assume a framework, theme, or token system Easecraft does not ship.

## Project references

- [ADR 0001: separate public package boundaries](../../../docs/adr/0001-separate-public-package-boundaries.md)
- [ADR 0003: consumer-owned runtime styling](../../../docs/adr/0003-keep-runtime-styling-consumer-owned.md)
- [Docs root layout](../../../apps/docs/app/layout.tsx)
- [Docs styles](../../../apps/docs/app/globals.css)
- [Motion tokens](../../../packages/tokens/src/index.ts)
