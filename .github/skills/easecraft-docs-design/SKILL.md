---
name: easecraft-docs-design
description: Design and extend the Easecraft Next.js documentation, explorer, playground, examples, and registry adoption flows without breaking their contracts.
---

# Easecraft Docs Design

## When to use

Use for the Next.js App Router application in `apps/docs`: discovery, component and composition pages, demos, code examples, playground, and installation or copy-source guidance.

## Experience and architecture

- Preserve the existing explorer, component detail pages, timeline foundation, playground, and registry delivery flows. Improve the existing paths before adding another destination.
- Compositions are hidden until there are more components to build them from. Do not link to them or redesign them before the maintainers bring them back. Their page files are called `page.hidden.tsx`, so they have no route, and [`next.config.ts`](../../../apps/docs/next.config.ts) sends old links to `/`. To bring them back, rename those files to `page.tsx`, remove the redirect, and add the link to `destinations` and `components` in [`site-header.tsx`](../../../apps/docs/app/site-header.tsx).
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
- "Open in Playground" links carry the stage's settings through the playground's URL contract. A test decodes every one.
- Keep container units out of the Text Reveal specimen. It is the one the server sends, and there they make browsers lay out the page before its fonts are ready, and then again.

## Playground

`/playground` opens one component with its default example, from the "Open in Playground" link on the component's page. It is not in the navigation and has no component picker, because people choose in the explorer. Without a component it goes on with the last session, or to the explorer. Its parts are in `apps/docs/app/playground`.

| File | Holds |
| --- | --- |
| [`definitions/`](../../../apps/docs/app/playground/definitions/definition.ts) | One definition per component: its settings in groups, its example for the generated code, and its tracks in the timing chart |
| [`stages/`](../../../apps/docs/app/playground/stages/stage.ts) | One stage per component, on the real runtime |
| [`fields.ts`](../../../apps/docs/app/playground/fields.ts) | The kinds of settings, and how each is read from a link and written to one |
| [`playground-code.ts`](../../../apps/docs/app/playground/playground-code.ts) | The generated code, laid out by `printer.ts` |
| [`playground-workbench.tsx`](../../../apps/docs/app/playground/playground-workbench.tsx) | The page around them. Like `controls.tsx`, `timing-chart.tsx` and `code-panel.tsx`, it knows no component |

- To add a component, write a definition and a stage, and enter both in the `index` files. The typecheck fails until they are there. The tests cover a new definition by themselves: each setting has to change the code, survive a link, and compile at both ends of its range.
- A setting names the public prop it sets, what the component does without that prop (`standard` or `token`), and whether changing it plays the motion again (`plays`). Put settings that do nothing next to others into `idle`, which hides them and keeps them out of the code. Never add a setting for something the component does not offer.
- The groups of settings are an Animated Accordion with exactly one open, which is the first one to begin with. So put what people need first into that one. Closed groups say how many of their settings were changed.
- Settings, code and timing follow every change at once. The stage follows when changes have stopped for a moment. Do not key a stage on its settings: key only what has to play again, on `take.count`.
- Links leave out what is at its default, so the defaults are part of the contract, and a test pins them. Give a setting `aliases` when its old words in links need a new meaning.
- Generated code only sets what differs from what the component does by itself, and has to match Prettier's output. The panel shows it in short lines, and copying gives the usual 80 columns. Only the code scrolls there, so keep what explains it above it.
- There are three layouts: side by side from 75em, a switching panel beside the stage from 48em, and the stage above that panel below it. They are in em so that enlarged text gets a layout with room for it.
- The page itself does not scroll, only its parts do. Whatever moves has to rest inside its own box, because even an invisible element that ends outside makes the page wider. Check this after Replay, not only at rest, and with visible scrollbars: headless Chromium hides them unless Playwright gets `ignore_default_args=["--hide-scrollbars"]`.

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
