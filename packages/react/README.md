# easecraft

Accessible React motion primitives and animated components powered by Anime.js.

## Install

```bash
pnpm add easecraft
```

Easecraft supports React and React DOM 18.2 through 19.

## Usage

```tsx
import { MotionProvider, TextReveal } from "easecraft";

export function Example() {
  return (
    <MotionProvider reducedMotion="system">
      <TextReveal preset="fade-rise" split="words">
        Motion should explain what changed.
      </TextReveal>
    </MotionProvider>
  );
}
```

Every component includes reduced-motion behavior and keeps its semantic content available before animation enhancement.

## Styling

Easecraft ships no stylesheet and needs no theme provider. Style components with `className` and `style` props, the `data-easecraft-*` attributes, or CSS custom properties. Set the shared properties once to cover every component that reads them:

```css
:root {
  --easecraft-color-surface: #18181b;
  --easecraft-color-text: #fafafa;
  --easecraft-color-border: #71717a;
  --easecraft-color-accent: #a78bfa;
  --easecraft-radius-surface: 12px;
}
```

| Shared property | `MotionDialog` | `ToastStack` | `AnimatedTabs` | Default |
| --- | --- | --- | --- | --- |
| `--easecraft-color-surface` | `--easecraft-dialog-background` | `--easecraft-toast-background` | | `Canvas` |
| `--easecraft-color-text` | `--easecraft-dialog-foreground` | `--easecraft-toast-foreground` | | `CanvasText` |
| `--easecraft-color-border` | | `--easecraft-toast-border` | | `GrayText` |
| `--easecraft-color-accent` | | | `--easecraft-tabs-indicator` | `currentColor` |
| `--easecraft-radius-surface` | `--easecraft-dialog-radius` | `--easecraft-toast-radius` | | `6px` |

A component's own property wins over the shared one. These have no shared property: `--easecraft-dialog-overlay`, `--easecraft-dialog-padding`, `--easecraft-toast-shadow` and `--easecraft-toast-padding`. Components missing from the table paint no surface, so your own classes style them.

Custom properties inherit, so a theme is a selector of your choice:

```css
[data-theme="dark"] {
  color-scheme: dark;
  --easecraft-color-surface: #18181b;
  --easecraft-color-text: #fafafa;
}

.billing {
  --easecraft-color-accent: #b45309;
}
```

- Set the surface and the text together, so they keep their contrast. Left alone, both follow `color-scheme`.
- `MotionDialog` opens in `document.body`, outside a container such as `.billing`. Pass that container as `portalContainer`, or set the properties on `portalClassName`.
- `style` props still win over every property.
- The properties cover appearance only. Motion is set with `MotionProvider` tokens.

## Timelines

Compose named steps while Easecraft owns scoping, cleanup, playback controls, and reduced-motion completion:

```tsx
import { Timeline, type TimelineSetup } from "easecraft";

const setupTimeline: TimelineSetup = ({ timeline, tokens }) => {
  timeline
    .label("intro", 0)
    .add(
      "[data-step='title']",
      {
        duration: tokens.duration.normal,
        ease: tokens.easing.enter,
        opacity: [0, 1],
        y: [tokens.distance.medium, 0],
      },
      "intro",
    )
    .add(
      "[data-step='summary']",
      {
        duration: tokens.duration.fast,
        opacity: [0, 1],
      },
      "intro+=120",
    );
};

export function IntroSequence() {
  return (
    <Timeline setup={setupTimeline}>
      {({ restart }) => (
        <>
          <h2 data-step="title">Motion with order.</h2>
          <p data-step="summary">Named positions keep each transition intentional.</p>
          <button onClick={restart} type="button">
            Replay
          </button>
        </>
      )}
    </Timeline>
  );
}
```

Use `useTimeline` directly when an existing host component needs the same scoped builder and stable `play`, `pause`, `restart`, `reverse`, and `seek` controls.

[Documentation](https://easecraft-docs.vercel.app) | [Components](https://easecraft-docs.vercel.app/components/text-reveal) | [Source](https://github.com/Eswar2000/easecraft/tree/main/packages/react)

## License

MIT