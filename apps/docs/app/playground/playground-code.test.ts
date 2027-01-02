import { resolve } from "node:path";
import {
  componentSlugs,
  getInstallCommand,
  getInstallPlan,
  type ComponentSlug,
} from "easecraft-registry";
import { format } from "prettier";
import {
  createCompilerHost,
  createProgram,
  formatDiagnostics,
  getPreEmitDiagnostics,
  parseJsonConfigFileContent,
  sys,
} from "typescript";
import { describe, expect, it } from "vitest";

import type { FieldValue } from "./fields";
import {
  generatePlaygroundCode,
  getPlaygroundCodeLines,
  getPlaygroundInstallCommand,
} from "./playground-code";
import { getExtremeState } from "./playground-fixtures";
import {
  changePlaygroundState,
  getDefaultPlaygroundState,
  getPlaygroundFields,
  viewFields,
  type PlaygroundState,
} from "./playground-state";

/** Few settings and short texts, so that most of it could stand on one line. */
function getBriefState(slug: ComponentSlug): PlaygroundState {
  const changes: Record<string, FieldValue> = { delay: 80, duration: 440 };

  for (const [name, { kind }] of Object.entries(getPlaygroundFields(slug))) {
    if (kind === "text") {
      changes[name] = "Hi";
    } else if (kind === "items") {
      changes[name] = [{ id: 0, text: "Yes", title: "Hi" }];
    }
  }

  return changePlaygroundState(getDefaultPlaygroundState(slug), changes);
}

/** Every component at its defaults and at both ends of all its settings, in every code mode. */
const examples = componentSlugs.flatMap((slug) =>
  [
    ["default", getDefaultPlaygroundState(slug)] as const,
    ["lowest", getExtremeState(slug, false)] as const,
    ["highest", getExtremeState(slug, true)] as const,
    ["brief", getBriefState(slug)] as const,
  ].flatMap(([level, state]) =>
    viewFields.codeMode.options.map(([mode]) => ({
      code: generatePlaygroundCode(state, mode),
      mode,
      name: `${slug}-${level}-${mode}`,
      state,
    })),
  ),
);

describe("every generated example", () => {
  it("compiles against the real package and sources with strict types", () => {
    const workspaceRoot = resolve(import.meta.dirname, "..", "..", "..", "..");
    const files = new Map(
      examples.map(({ code, name }) => [resolve(import.meta.dirname, `${name}.tsx`), code]),
    );
    const paths = Object.fromEntries(
      componentSlugs.flatMap((slug) =>
        getInstallPlan(slug, "copy-source").files.map((file) => [
          `@/${file.destinationPath.replace(/\.tsx?$/u, "")}`,
          [resolve(workspaceRoot, file.sourcePath)],
        ]),
      ),
    );
    const { errors, options } = parseJsonConfigFileContent(
      { extends: "easecraft-typescript-config/react.json" },
      sys,
      import.meta.dirname,
      { exactOptionalPropertyTypes: true, noEmit: true, paths, strict: true },
    );
    // Only the examples are virtual. What they import is read from disk.
    const host = createCompilerHost(options);
    const readFile = host.readFile.bind(host);
    host.readFile = (fileName) => files.get(resolve(fileName)) ?? readFile(fileName);
    const program = createProgram([...files.keys()], options, host);

    expect(formatDiagnostics([...errors, ...getPreEmitDiagnostics(program)], host)).toBe("");
  }, 60_000);

  it("is laid out the way Prettier would, and only broken differently for the panel", async () => {
    // Lines and the commas that come with them are all that may differ.
    const join = (code: string) => code.replace(/\s+/gu, "").replace(/,(?=[\])}])/gu, "");

    for (const { code, mode, name, state } of examples) {
      expect(code, name).toBe(await format(code, { parser: "typescript" }));
      expect(join(generatePlaygroundCode(state, mode, 48)), name).toBe(join(code));
    }
  }, 60_000);
});

describe("generated code", () => {
  const text = getDefaultPlaygroundState("text-reveal");
  const notices = getDefaultPlaygroundState("toast-stack");
  const change = (state: PlaygroundState, changes: Parameters<typeof changePlaygroundState>[1]) =>
    changePlaygroundState(state, changes);

  it("only sets what the component would not do by itself", () => {
    const example = (props: string) => `"use client";

import { MotionProvider, TextReveal } from "easecraft";

export function Example() {
  return (
    <MotionProvider reducedMotion="system">
      <TextReveal${props}>Hello</TextReveal>
    </MotionProvider>
  );
}
`;

    const hello = change(text, { text: "Hello" });
    expect(generatePlaygroundCode(hello)).toBe(example(""));
    expect(generatePlaygroundCode(change(hello, { duration: 440 }))).toBe(
      example(" duration={440}"),
    );
    expect(generatePlaygroundCode(change(text, { reducedMotion: true }))).toContain(
      '<MotionProvider reducedMotion="always">',
    );
  });

  it("marks the lines that the settings have changed, but not the brackets around them", () => {
    const state = change(text, { distance: 24, duration: 440, easing: "emphasized", stagger: 90 });
    const marked = (shown: PlaygroundState) =>
      getPlaygroundCodeLines(shown, 48).flatMap(({ changed, text: line }) =>
        changed ? [line.trim()] : [],
      );

    expect(marked(text)).toEqual([]);
    expect(marked(state)).toEqual([
      "distance={24}",
      "duration={440}",
      'easing="emphasized"',
      "stagger={90}",
    ]);
  });

  it("puts timings into tokens, and gives one that is taken another name", () => {
    const tokens = generatePlaygroundCode(change(text, { duration: 440 }), "token-override");
    expect(tokens).toContain("  duration: { normal: 440 },");
    expect(tokens).toContain("tokens={motionTokens}");
    expect(tokens).toContain("<TextReveal>");

    // Coming in and closing up both read the normal duration.
    expect(generatePlaygroundCode(notices, "token-override")).toContain(
      "duration: { fast: 180, normal: 300 },",
    );
    const apart = generatePlaygroundCode(change(notices, { duration: 440 }), "token-override");
    expect(apart).toContain("duration: { fast: 180, normal: 440, slow: 300 },");
    expect(apart).toContain('reflowDuration="slow"');
  });

  it("takes imports and commands from the install plans of the registry", () => {
    expect(generatePlaygroundCode(text, "copy-source")).toContain(`
import { TextReveal } from "@/components/easecraft/text-reveal";
import { MotionProvider } from "@/components/easecraft/motion-provider";
`);
    expect(getPlaygroundInstallCommand(notices, "copy-source")).toBe(
      getInstallCommand(getInstallPlan("toast-stack", "copy-source")),
    );
    expect(getPlaygroundInstallCommand(notices, "token-override")).toBe(
      getInstallCommand(getInstallPlan("toast-stack", "package")),
    );
  });
});
