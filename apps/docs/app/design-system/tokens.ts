/** Reads tokens.css, so the reference page and the tests describe shipped values, not a copy. */

export interface Token {
  readonly name: string;
  readonly value: string;
}

export interface TokenGroup {
  readonly note: string;
  readonly title: string;
  readonly tokens: readonly Token[];
}

/** Each comment in the first `:root` block opens a group: "Title. Optional note." */
export function parseTokenGroups(css: string): readonly TokenGroup[] {
  const root = /:root \{([\s\S]*?)\n\}/u.exec(css)?.[1] ?? "";

  return root
    .split("/*")
    .slice(1)
    .map((chunk) => {
      const [comment = "", declarations = ""] = chunk.split("*/");
      const text = comment.replace(/[\s*]+/gu, " ").trim();
      const title = text.split(".")[0] ?? "";

      return {
        note: text.slice(title.length + 1).trim(),
        title,
        tokens: [...declarations.matchAll(/(--[\w-]+):\s*([^;]+);/gu)].map(
          ([, name = "", value = ""]) => ({ name, value: value.replace(/\s+/gu, " ") }),
        ),
      };
    });
}

/** Follows `var()` references between tokens. Unknown names stay as written. */
export function resolveToken(tokens: ReadonlyMap<string, string>, value: string): string {
  return value.replace(/var\((--[\w-]+)(?:,[^)]*)?\)/gu, (reference, name: string) => {
    const next = tokens.get(name);
    return next === undefined ? reference : resolveToken(tokens, next);
  });
}

function luminance(hex: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** WCAG contrast between two `#rrggbb` colors. */
export function contrastRatio(first: string, second: string) {
  const [a, b] = [luminance(first), luminance(second)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Every pairing the patterns rely on. Type needs 4.5:1; edges, rings and marks need 3:1. */
export const contrastPairs = [
  {
    foreground: "--color-text",
    backgrounds: [
      "--color-page",
      "--color-surface",
      "--color-surface-secondary",
      "--color-hover",
      "--color-hover-quiet",
      "--color-active",
      "--color-highlight",
    ],
    minimum: 4.5,
  },
  {
    foreground: "--color-text-secondary",
    backgrounds: ["--color-page", "--color-surface", "--color-hover-quiet", "--color-highlight"],
    minimum: 4.5,
  },
  {
    foreground: "--color-text-muted",
    backgrounds: [
      "--color-page",
      "--color-surface",
      "--color-surface-secondary",
      "--color-surface-disabled",
    ],
    minimum: 4.5,
  },
  {
    foreground: "--color-text-inverse",
    backgrounds: [
      "--color-surface-inverse",
      "--color-action",
      "--color-selected",
      "--color-success",
    ],
    minimum: 4.5,
  },
  {
    foreground: "--color-text-inverse-muted",
    backgrounds: ["--color-surface-inverse"],
    minimum: 4.5,
  },
  {
    foreground: "--color-accent-text",
    backgrounds: ["--color-page", "--color-surface"],
    minimum: 4.5,
  },
  {
    foreground: "--color-guide-text",
    backgrounds: ["--color-page", "--color-surface", "--color-surface-secondary"],
    minimum: 4.5,
  },
  { foreground: "--color-success", backgrounds: ["--color-page", "--color-surface"], minimum: 4.5 },
  { foreground: "--color-error", backgrounds: ["--color-page", "--color-surface"], minimum: 4.5 },
  {
    foreground: "--color-border",
    backgrounds: ["--color-page", "--color-surface", "--color-surface-disabled"],
    minimum: 3,
  },
  {
    foreground: "--color-focus",
    backgrounds: ["--color-page", "--color-surface", "--color-surface-secondary"],
    minimum: 3,
  },
  {
    foreground: "--color-focus-inverse",
    backgrounds: ["--color-surface-inverse"],
    minimum: 3,
  },
  {
    foreground: "--color-accent",
    backgrounds: ["--color-page", "--color-surface-secondary"],
    minimum: 3,
  },
] as const;
