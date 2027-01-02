# ADR 0006: Share CSS Variables Across Runtime Components

- Status: Accepted
- Date: 2027-01-02

## Context

[ADR 0003](0003-keep-runtime-styling-consumer-owned.md) lets consumers override structural defaults through CSS custom properties. Each component named its own, such as `--easecraft-dialog-background`, so an application theme had to set the same color once per component and repeat that for every theme.

The documentation site also gained Light and Dark themes. Its tokens must not become a dependency of the runtime.

## Decision

Components that paint a surface or an indicator read a component property first, then a shared one, then the default they always had:

```css
background: var(--easecraft-dialog-background, var(--easecraft-color-surface, Canvas));
```

- The shared properties are `--easecraft-color-surface`, `--easecraft-color-text`, `--easecraft-color-border`, `--easecraft-color-accent` and `--easecraft-radius-surface`.
- Every fallback is written inline. No stylesheet, provider or script defines the properties, and with none set a component looks as it did before.
- A shared property exists only if a component reads it. `MotionDialog`, `ToastStack` and `AnimatedTabs` do today.
- Documentation tokens (`--color-*` in `apps/docs`) are a separate set. The site passes values to components only through the public properties, like any other consumer.
- Motion stays in `easecraft-tokens`.

## Consequences

- One rule themes every component that reads the properties, at the root or in any container.
- Further themes are further CSS selectors, with no change to the runtime.
- Property names are public API. Renaming or removing one is a breaking change.
- Dialogs are portaled to `document.body`, so a scoped theme reaches them only through `portalContainer` or `portalClassName`.
- There is no control radius or control color, because no component paints a control.

## Revisit When

Reconsider the shared set when a component needs a role it does not cover, or when consumers ask for a ready-made theme. That theme could be an optional stylesheet that sets these properties.
