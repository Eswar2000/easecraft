---
name: easecraft-docs-design
description: Design and extend the Easecraft Next.js documentation, explorer, playground, examples, and registry adoption flows without breaking their contracts.
---

# Easecraft Docs Design

## When to use

Use for the Next.js App Router application in `apps/docs`: discovery, component and composition pages, demos, code examples, playground, and installation or copy-source guidance.

## Experience and architecture

- Preserve the existing explorer, component detail pages, timeline foundation, playground, and registry delivery flows. Improve the existing paths before adding another destination.
- Compositions are hidden until there are more components to build them from. Do not link to them or redesign them before the maintainers bring them back. Their page files are called `page.hidden.tsx`, so they have no route, and [`next.config.ts`](../../../apps/docs/next.config.ts) sends old links to `/`. To bring them back, rename those files to `page.tsx`, remove the redirect, and add the link to `destinations`, `catalog` and `components` in [`site-header.tsx`](../../../apps/docs/app/site-header.tsx).
- Keep server-rendered documentation and metadata in App Router pages where possible; isolate interactive demos and controls behind the existing client-component boundary. Preserve deterministic rendering and strict mode behavior.
- Use registry metadata and `getInstallPlan` / `getCompositionInstallPlan` as the source of truth for delivery details. Do not duplicate dependency resolution, file lists, or install commands in prose or UI.
- Explain both `package` and `copy-source` adoption accurately, including what files and dependencies each plan supplies. Keep docs previews representative of what a consumer can actually install.
- Make code examples executable against real public exports and the supported React range. Keep API tables, accessibility notes, demo behavior, and generated code consistent with implementation.
- Keep docs visual styling in `apps/docs`; do not make the runtime depend on documentation CSS or typography.

## Component explorer

`/` is an index of every component, beside a stage that plays one of them. Its parts are in `apps/docs/app/explorer`.

| File | Holds |
| --- | --- |
| [`catalog.ts`](../../../apps/docs/app/explorer/catalog.ts) | The groups, worked out from the registry's `motion` flags, and the words for each component |
| [`specimens.tsx`](../../../apps/docs/app/explorer/specimens.tsx) | One specimen per component, built on the real runtime and only on props it has |
| [`stage.tsx`](../../../apps/docs/app/explorer/stage.tsx) | The open component: its title bar, specimen and pace switches |

- A new registry component fails the typecheck until it has words and a specimen. Let the specimen say in words what it is doing.
- The URL fragment names the open component. Fragments that name anything else, such as `#motion-policy`, must leave it open.
- A stage follows its own row in the document, so Tab leads from a name into its stage. CSS places it beside the index above 1040px and leaves it under its row below that.
- Only the open component is mounted, and nothing runs while it rests.
- Black bands name things: the groups in the index and the component on the stage. Whatever stands on paper is the component itself. Keep that apart, or a title reads as part of a demo such as the accordion.
- Leave out drawings and figures about the motion, such as frame counts. Visitors came to try the component.
- Do not make the stage sticky. Lists compare item positions in page coordinates, so scrolling while items move would throw them by the scrolled distance.
- "More settings" links carry the stage's settings through the playground's URL contract. A test decodes every one.
- Keep container units out of the Text Reveal specimen. It is the one the server sends, and there they make browsers lay out the page before its fonts are ready, and then again.

## Themes

- [`theme/theme.ts`](../../../apps/docs/app/theme/theme.ts) holds the theme: a script that runs in `<head>` before the first paint, and the store the header's selector uses. Both must give the same result; `theme.test.tsx` runs the script and compares them.
- The site's theme has its own storage key. Keep it out of the playground's URL, storage and generated code.
- Consumers style components with `--easecraft-*` variables, explained in [ADR 0006](../../../docs/adr/0006-share-css-variables-across-runtime-components.md). Docs tokens may feed those variables, never the other way round.

## Compatibility contracts

- Treat the playground URL format, query names, version, state parsing, and storage key/schema as compatibility contracts. Extend parsers and serializers compatibly; do not rename or repurpose persisted fields casually.
- Preserve the documented `/playground` route and share-link behavior.
- Keep docs deployment and public npm releases independent, as required by [ADR 0005](../../../docs/adr/0005-separate-docs-hosting-and-package-releases.md).
- Preserve accessible navigation, labels, keyboard operation, focus-visible styles, responsive layouts, and system reduced motion. Follow [easecraft-visual-qa](../easecraft-visual-qa/SKILL.md) for verification.

## Practical example

When adding a component detail page, use the existing App Router page structure: a real demo, registry-backed delivery panel, package usage example, typed API reference, and accessibility behavior. Do not invent an install command or copy-source file list locally. Start from [Text Reveal](../../../apps/docs/app/components/text-reveal/page.tsx), the first page on the shared `.doc-*` patterns described in [easecraft-design-system](../easecraft-design-system/SKILL.md).

## Related skills

Use [impeccable](../impeccable/SKILL.md), [frontend-design](../frontend-design/SKILL.md), or [ui-ux-pro-max](../ui-ux-pro-max/SKILL.md) for visual and UX exploration; use [vercel-react-best-practices](../vercel-react-best-practices/SKILL.md) for React performance. Their general guidance complements the Next.js and registry contracts here; it does not override compatibility requirements.

## Project references

- [ADR 0004: dual registry delivery](../../../docs/adr/0004-support-package-and-copy-source-delivery.md)
- [ADR 0005: independent docs and package releases](../../../docs/adr/0005-separate-docs-hosting-and-package-releases.md)
- [Component explorer](../../../apps/docs/app/component-explorer.tsx)
- [Component detail example](../../../apps/docs/app/components/animated-tabs/page.tsx)
- [Composition detail page, hidden](../../../apps/docs/app/compositions/[slug]/page.hidden.tsx)
- [Registry delivery source](../../../apps/docs/app/registry-delivery/delivery-source.ts)
- [Registry delivery panel](../../../apps/docs/app/registry-delivery/registry-delivery-panel.tsx)
- [Playground URL and storage compatibility](../../../apps/docs/app/playground/playground-persistence.ts)
- [Playground state tests](../../../apps/docs/app/playground/playground-persistence.test.ts)
- [Docs styles and responsive rules](../../../apps/docs/app/globals.css)
