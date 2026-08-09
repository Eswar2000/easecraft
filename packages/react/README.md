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