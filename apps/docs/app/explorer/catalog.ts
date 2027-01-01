import {
  listComponents,
  type ComponentMotionCapabilities,
  type ComponentSlug,
  type RegisteredComponent,
} from "easecraft-registry";

export type ChangeId = "arrives" | "changes" | "opens" | "rearranges";
export type ChangeFilter = "all" | ChangeId;

interface Change {
  readonly covers: (motion: ComponentMotionCapabilities) => boolean;
  readonly heading: string;
  readonly id: ChangeId;
  readonly label: string;
}

/**
 * The explorer groups components by the change they explain. The registry's motion flags decide, so
 * each component lands in exactly one group and there is no second list to keep in step.
 */
export const changes: readonly Change[] = [
  {
    // Nothing drives it. It plays when its content shows up.
    covers: ({ controlled }) => !controlled,
    heading: "When something arrives",
    id: "arrives",
    label: "Arrives",
  },
  {
    covers: ({ controlled, exit }) => controlled && !exit,
    heading: "When a value or view changes",
    id: "changes",
    label: "Changes",
  },
  {
    covers: ({ controlled, exit, layout }) => controlled && exit && !layout,
    heading: "When something opens or closes",
    id: "opens",
    label: "Opens",
  },
  {
    // Something leaves, and what stays moves over.
    covers: ({ controlled, exit, layout }) => controlled && exit && layout,
    heading: "When a list rearranges",
    id: "rearranges",
    label: "Rearranges",
  },
];

interface Copy {
  /** What it does, short enough for one line of the index. */
  readonly does: string;
  /** Other names people search for. */
  readonly terms: string;
  readonly use: string;
}

const copy: Readonly<Record<ComponentSlug, Copy>> = {
  "animated-accordion": {
    does: "Opens to the height of its content",
    terms: "disclosure collapse expand faq",
    use: "Use it for detail most people can skip. It measures each panel, so you never set a height.",
  },
  "animated-tabs": {
    does: "A marker moves, the page follows",
    terms: "tab bar segmented indicator",
    use: "Use it for views side by side. Each page comes from the side you moved towards.",
  },
  "filter-grid": {
    does: "What still matches flows together",
    terms: "gallery category sort",
    use: "Use it for collections people narrow down. The new count is announced right away.",
  },
  "motion-dialog": {
    does: "Holds your focus until it has left",
    terms: "modal popup overlay",
    use: "Use it to settle something first. Focus goes in, stays in, and returns to the button you pressed.",
  },
  "number-ticker": {
    does: "Counts from the old value to the new",
    terms: "counter statistic price odometer",
    use: "Use it for totals, prices and scores. Screen readers get the final number, never the ones in between.",
  },
  "scroll-reveal": {
    does: "Waits until it scrolls into view",
    terms: "viewport intersection observer parallax",
    use: "Use it further down a page. Without JavaScript, or with reduced motion, the content is simply there.",
  },
  "staggered-list": {
    does: "Takes turns, then closes the gaps",
    terms: "reorder shuffle insert remove stagger",
    use: "Use it for lists that change as people look. If a focused item goes, focus moves to its neighbor.",
  },
  "text-reveal": {
    does: "One line, word or letter at a time",
    terms: "headline typography split characters",
    use: "Use it for headlines people should read in order. Screen readers get the whole sentence at once.",
  },
  "toast-stack": {
    does: "Notices queue, wait and leave",
    terms: "notification snackbar alert message",
    use: "Use it for news that should not interrupt. Timers stop while you point at a notice or focus it.",
  },
};

export interface CatalogEntry extends RegisteredComponent, Copy {
  readonly change: ChangeId;
  readonly words: string;
}

/** In the order the index lists them. */
export const catalog: readonly CatalogEntry[] = changes.flatMap((change) =>
  listComponents()
    .filter(({ motion }) => change.covers(motion))
    .map((component) => {
      const text = copy[component.slug];
      return {
        ...component,
        ...text,
        change: change.id,
        words: [
          component.name,
          component.exportName,
          component.category,
          component.description,
          component.accessibility.pattern,
          change.heading,
          change.label,
          text.does,
          text.terms,
          text.use,
        ]
          .join(" ")
          .toLowerCase(),
      };
    }),
);

export function findComponents(query: string, change: ChangeFilter): readonly CatalogEntry[] {
  const terms = query.toLowerCase().split(/\s+/u);
  return catalog.filter(
    (component) =>
      (change === "all" || component.change === change) &&
      terms.every((term) => component.words.includes(term)),
  );
}
