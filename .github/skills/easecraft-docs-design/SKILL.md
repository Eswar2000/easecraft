---
name: easecraft-docs-design
description: Design and extend the Easecraft Next.js documentation, explorer, playground, examples, and registry adoption flows without breaking their contracts.
---

# Easecraft Docs Design

## When to use

Use for the Next.js App Router application in `apps/docs`: discovery, component and composition pages, demos, code examples, playground, and installation or copy-source guidance.

## Experience and architecture

- Preserve the existing explorer, component detail pages, composition explorer and detail pages, timeline foundation, playground, and registry delivery flows. Improve the existing paths before adding another destination.
- Keep server-rendered documentation and metadata in App Router pages where possible; isolate interactive demos and controls behind the existing client-component boundary. Preserve deterministic rendering and strict mode behavior.
- Use registry metadata and `getInstallPlan` / `getCompositionInstallPlan` as the source of truth for delivery details. Do not duplicate dependency resolution, file lists, or install commands in prose or UI.
- Explain both `package` and `copy-source` adoption accurately, including what files and dependencies each plan supplies. Keep docs previews representative of what a consumer can actually install.
- Make code examples executable against real public exports and the supported React range. Keep API tables, accessibility notes, demo behavior, and generated code consistent with implementation.
- Keep docs visual styling in `apps/docs`; do not make the runtime depend on documentation CSS or typography.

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
- [Composition detail page](../../../apps/docs/app/compositions/[slug]/page.tsx)
- [Registry delivery source](../../../apps/docs/app/registry-delivery/delivery-source.ts)
- [Registry delivery panel](../../../apps/docs/app/registry-delivery/registry-delivery-panel.tsx)
- [Playground URL and storage compatibility](../../../apps/docs/app/playground/playground-persistence.ts)
- [Playground state tests](../../../apps/docs/app/playground/playground-persistence.test.ts)
- [Docs styles and responsive rules](../../../apps/docs/app/globals.css)
