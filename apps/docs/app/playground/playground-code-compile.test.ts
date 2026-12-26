import { resolve } from "node:path";
import { getInstallPlan } from "easecraft-registry";
import {
  createCompilerHost,
  createProgram,
  formatDiagnostics,
  getPreEmitDiagnostics,
  parseJsonConfigFileContent,
  sys,
} from "typescript";
import { expect, it } from "vitest";

import { generatePlaygroundCode, playgroundCodeModes } from "./playground-code";
import {
  getDefaultPlaygroundState,
  parsePlaygroundState,
  playgroundComponents,
  type AnimatedAccordionPlaygroundState,
  type PlaygroundState,
} from "./playground-state";

const accordionCases = {
  "single-expanded": { accordionMode: "single", collapsible: false, expanded: ["semantics"] },
  "single-collapsed": { accordionMode: "single", collapsible: true, expanded: [] },
  "single-collapsed-fixed": { accordionMode: "single", collapsible: false, expanded: [] },
  "multiple-empty": { accordionMode: "multiple", expanded: [] },
  "multiple-expanded": { accordionMode: "multiple", expanded: ["lifecycle", "interruption"] },
} satisfies Record<string, Partial<AnimatedAccordionPlaygroundState>>;

it("compiles every playground template with strict optional props", () => {
  const workspaceRoot = resolve(import.meta.dirname, "..", "..", "..", "..");
  const examples = new Map<string, string>();
  const paths: Record<string, string[]> = {};

  function addExamples(name: string, state: PlaygroundState) {
    for (const mode of playgroundCodeModes) {
      const fileName = resolve(import.meta.dirname, `${name}-${mode}.tsx`);
      examples.set(fileName, generatePlaygroundCode(state, mode));
    }
  }

  for (const component of playgroundComponents) {
    addExamples(component, getDefaultPlaygroundState(component));
    for (const file of getInstallPlan(component, "copy-source").files) {
      const alias = `@/${file.destinationPath.replace(/\.tsx?$/u, "")}`;
      paths[alias] = [resolve(workspaceRoot, file.sourcePath)];
    }
  }
  for (const [name, settings] of Object.entries(accordionCases)) {
    addExamples(
      `accordion-${name}`,
      parsePlaygroundState({ component: "animated-accordion", ...settings }),
    );
  }

  const { options, errors } = parseJsonConfigFileContent(
    { extends: "easecraft-typescript-config/react.json" },
    sys,
    import.meta.dirname,
    { exactOptionalPropertyTypes: true, noEmit: true, paths, strict: true },
  );
  // Only the generated entry points are virtual; imports use the real package and registry sources.
  const host = createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  host.readFile = (fileName) => examples.get(resolve(fileName)) ?? readFile(fileName);
  const program = createProgram([...examples.keys()], options, host);

  expect(formatDiagnostics([...errors, ...getPreEmitDiagnostics(program)], host)).toBe("");
}, 15_000);
