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

## Visual language: the timing sheet

The docs look like a motion timing sheet: ink on paper, square, ruled and typographic. Preserve and refine this language rather than replacing it with a generic component-library theme.

- **The page is paper.** Ruled grid appears only on a stage, where something moves. Do not put grid behind reading text.
- **Rule weight is hierarchy.** `--rule-section` opens a section, `--rule-frame` frames an object, `--rule-row` separates rows. Reach for a rule before a card.
- **Each accent has one job.** Vermilion points: to a pressed control, a link, the current page or a starting point. Cyan draws guides, and the focus ring on ink. Yellow means under the pointer, switched on, or lifted. Filled buttons are ink, not an accent. Do not use an accent as decoration, or a boxed yellow label that reads as a hovered button.
- **Type has three voices.** Bricolage Grotesque speaks, Source Sans 3 explains, IBM Plex Mono measures: code, values and metadata only. Control labels are Source Sans 3. No uppercase labels, and no label above a section heading.
- **Elevation is a flat offset plate**, one lifted object per stage. No blurred shadows, gradients or glows.
- **The logo is the one exception.** The header shows the whole word, drawn in [`logo.tsx`](../../../apps/docs/app/logo.tsx). Browser tabs and home screens show a plain E without the streaks, in `icon.svg`, `favicon.ico` and `apple-icon.png`. Do not carry their gradients or the amber over to pages and controls.

## Where it lives

| File in `apps/docs/app` | Holds |
| --- | --- |
| [`design-system/tokens.css`](../../../apps/docs/app/design-system/tokens.css) | Every token: palette, semantic color, type, space, shape, layout |
| [`design-system/patterns.css`](../../../apps/docs/app/design-system/patterns.css) | The `.doc-*` presentation patterns |
| [`globals.css`](../../../apps/docs/app/globals.css) | Base styles, then page styles that predate the patterns |
| [`fonts/`](../../../apps/docs/app/fonts/README.md) | The font files, their licenses and the script that builds them |
| `/design-system` ([source](../../../apps/docs/app/design-system/page.tsx)) | Internal, unlinked, noindex reference generated from the files above |

- Read semantic roles (`--color-surface`, `--text-section`), not palette names or raw values. `design-system.test.tsx` fails on a solid color outside `tokens.css`, a token nothing reads, or a pairing below WCAG AA. Add new pairings to `contrastPairs` in `tokens.ts`.
- Take transition durations from `--duration-fast` and `--duration-instant`, which `layout.tsx` sets from `easecraft-tokens`. Do not define a second set of timings.
- Load typefaces from `fonts/` with `next/font/local`. `next/font/google` makes every build depend on network access, and a remote CSS `@import` is silently dropped by the build. The same test file rejects both.
- Keep tokens and themes inside the docs application. Light is the first block of `tokens.css`; Dark is the `:root[data-theme="dark"]` block, which sets only the roles that differ. The palette is the same in both. To add a theme, add a block and its name to `themes` in [`theme/theme.ts`](../../../apps/docs/app/theme/theme.ts).
- Give a new color role a Dark value, and use the role that says what the surface does: `--color-action` and `--color-selected` turn light in Dark and take `--color-text-action`, while code and bands stay dark and take `--color-text-inverse`.
- A surface painted in a fixed brand color, such as the playground's ink canvas, takes `data-theme="light"`, which restores the Light roles inside it. Text in that scope must set its own color, because an inherited one comes from outside.
- Make hover, pressed, selected, disabled, error and focus states distinguishable without relying on color alone, and check them on `/design-system`.

## Migrating a page

[Text Reveal](../../../apps/docs/app/components/text-reveal/page.tsx) is the pilot. [Number Ticker](../../../apps/docs/app/components/number-ticker/page.tsx), [Staggered List](../../../apps/docs/app/components/staggered-list/page.tsx), [Animated Tabs](../../../apps/docs/app/components/animated-tabs/page.tsx) and the [component explorer](../../../apps/docs/app/component-explorer.tsx) followed. For the next page:

1. Add `.doc-page` to the root. The site header and delivery panel switch over with it.
2. Swap page and demo markup to `.doc-*` classes. Keep content, ids, semantics and accessible names.
3. Delete the page's old rules from `globals.css`, and any compatibility token that loses its last reader.
4. Compare the other routes before and after; they should not change.

Keep the page around the specimen the same, but design each specimen for its own motion. `.doc-stage` and its grid suit things that move through space. Number Ticker changes a value in place, so it stands on the page with a timing chart instead. Staggered List moves items between places, so its places are ruled lines that stay still. Animated Tabs changes the page under a strip, so the strip is a heavy rule and the component's own indicator cuts through it. Without a `.doc-preview` frame, `.doc-controls` sits between two rules. Keep marks that only one specimen needs in a stylesheet beside its demo, as [`number-ticker.css`](../../../apps/docs/app/components/number-ticker/number-ticker.css) does. Draw them from what the component really does, not from a second animation. Set `transition-property: none` on anything the component places with inline styles. Under reduced motion `globals.css` shortens transitions to 0.01ms rather than removing them, so the old place would show for a frame.

When the last page moves, rename the enlisted classes in the header and delivery panel to `.doc-*` and drop every selector that starts with `.doc-page`.

## Practical example

For a new registry card, use the semantic surface, text and rule tokens, the display/body/mono type roles, and the shared focus-visible treatment. Do not add a global stylesheet import to `easecraft` to make the card or its copied component look correct.

## Related skills

Use [building-components](../building-components/SKILL.md) for general component construction and [impeccable](../impeccable/SKILL.md) or [ui-ux-pro-max](../ui-ux-pro-max/SKILL.md) for broader visual exploration. Apply this skill's docs/runtime boundary and existing Easecraft visual direction when their general suggestions assume a framework, theme, or token system Easecraft does not ship.

## Project references

- [ADR 0001: separate public package boundaries](../../../docs/adr/0001-separate-public-package-boundaries.md)
- [ADR 0003: consumer-owned runtime styling](../../../docs/adr/0003-keep-runtime-styling-consumer-owned.md)
- [Docs root layout](../../../apps/docs/app/layout.tsx)
- [Token parsing and contrast pairs](../../../apps/docs/app/design-system/tokens.ts)
- [Design-system tests](../../../apps/docs/app/design-system/design-system.test.tsx)
- [Motion tokens](../../../packages/tokens/src/index.ts)
