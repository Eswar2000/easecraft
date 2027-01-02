import { defaultMotionTokens } from "easecraft-tokens";
import {
  getInstallCommand,
  getInstallPlan,
  type ComponentSlug,
  type CopySourceFile,
} from "easecraft-registry";

import { getStandard, type Field, type FieldValue } from "./fields";
import {
  getActiveFields,
  getDefaultPlaygroundState,
  getDefinition,
  toSettings,
  type PlaygroundCodeMode,
  type PlaygroundState,
} from "./playground-state";
import {
  attribute,
  indentBy,
  printElement,
  printGroups,
  printImport,
  printList,
  standardWidth,
  type Prop,
} from "./printer";

const componentExportNames = {
  "animated-accordion": "AnimatedAccordion",
  "animated-tabs": "AnimatedTabs",
  "filter-grid": "FilterGrid",
  "motion-dialog": "MotionDialog",
  "number-ticker": "NumberTicker",
  "scroll-reveal": "ScrollReveal",
  "staggered-list": "StaggeredList",
  "text-reveal": "TextReveal",
  "toast-stack": "ToastStack",
} as const satisfies Readonly<Record<ComponentSlug, string>>;

function getCopySourceImport(component: ComponentSlug, role: CopySourceFile["role"]): string {
  const file = getInstallPlan(component, "copy-source").files.find(
    (candidate) =>
      candidate.role === role &&
      (role !== "component" || candidate.destinationPath.endsWith(`/${component}.tsx`)),
  );

  if (!file) {
    throw new Error(`Missing ${role} source for ${component}`);
  }

  return `@/${file.destinationPath.replace(/\.[^.]+$/u, "")}`;
}

function printImports(
  component: ComponentSlug,
  mode: PlaygroundCodeMode,
  types: readonly string[],
  width: number,
): string {
  const name = componentExportNames[component];

  if (mode === "copy-source") {
    return [
      printImport(
        [name, ...types.map((type) => `type ${type}`)],
        getCopySourceImport(component, "component"),
        width,
      ),
      printImport(["MotionProvider"], getCopySourceImport(component, "provider"), width),
    ].join("\n");
  }

  const tokenTypes = mode === "token-override" ? ["MotionTokenOverrides"] : [];
  const bare = (entry: string) => entry.replace("type ", "");
  const names = [
    name,
    "MotionProvider",
    ...[...types, ...tokenTypes].map((type) => `type ${type}`),
  ];

  return printImport(
    names.sort((first, second) => (bare(first) < bare(second) ? -1 : 1)),
    "easecraft",
    width,
  );
}

type TokenGroups = Partial<Record<"distance" | "duration" | "stagger", Record<string, number>>>;

/**
 * Collects the tokens a component reads, with the values from the settings. Returns the name to put
 * into the prop when the component would not read that token on its own.
 */
function setToken(tokens: TokenGroups, field: Field, value: FieldValue): string | undefined {
  if (field.kind !== "range" || !field.token || typeof value !== "number") {
    return undefined;
  }

  const [group, own] = field.token;
  const used = (tokens[group] ??= {});
  const name =
    (used[own] ?? value) === value
      ? own
      : (Object.keys(defaultMotionTokens[group])
          .reverse()
          .find((candidate) => !(candidate in used)) ?? own);

  used[name] = value;
  return name === own ? "" : name;
}

function printTokens(tokens: TokenGroups, width: number): string {
  const sort = <Value>(values: Readonly<Record<string, Value>>) =>
    Object.entries(values).sort(([first], [second]) => (first < second ? -1 : 1));

  return printGroups(
    "motionTokens",
    sort(tokens).map(([group, values]) => [
      group,
      sort(values).map(([name, value]) => [name, value.toString()] as const),
    ]),
    "MotionTokenOverrides",
    width,
  );
}

function printValue(value: FieldValue): string {
  return typeof value === "string" ? attribute(value) : `{${JSON.stringify(value)}}`;
}

const isHandler = ([name]: Prop) => /^on[A-Z]/u.test(name);

const byName = (first: Prop, second: Prop) =>
  Number(isHandler(first)) - Number(isHandler(second)) || (first[0] < second[0] ? -1 : 1);

/** A complete module. It only sets what differs from what the component does on its own. */
export function generatePlaygroundCode(
  state: PlaygroundState,
  mode: PlaygroundCodeMode = state.codeMode,
  width = standardWidth,
): string {
  const settings = toSettings(state);
  const {
    children,
    data = [],
    each,
    leading,
    props = [],
    react = [],
    setup = [],
    types = [],
  } = getDefinition(state.component).example(settings);
  const tokens: TokenGroups = {};

  const settingProps = Object.entries(getActiveFields(state)).flatMap(([name, field]): Prop[] => {
    const value = settings[name];

    if (field.prop === "" || value === undefined) {
      return [];
    }

    const token = mode === "token-override" ? setToken(tokens, field, value) : undefined;

    if (token === undefined) {
      return value === getStandard(field) ? [] : [[field.prop, printValue(value)]];
    }

    return token === "" ? [] : [[field.prop, `"${token}"`]];
  });

  const element = printElement(
    {
      ...(children ? { children } : {}),
      name: componentExportNames[state.component],
      props: [...settingProps, ...props].sort(byName),
    },
    each ? 8 : 6,
    width,
  );
  const providerProps = [
    `reducedMotion="${state.reducedMotion ? "always" : "system"}"`,
    ...(mode === "token-override" ? ["tokens={motionTokens}"] : []),
  ];
  const content = each
    ? [`{${each[0]}.map((${each[1]}) => (`, ...indentBy(element, 2), "))}"]
    : element;

  return [
    '"use client";',
    ...(react.length > 0 ? [printImport(react, "react", width)] : []),
    printImports(state.component, mode, types, width),
    ...(mode === "token-override" ? [printTokens(tokens, width)] : []),
    ...data.map((list) => printList(list, width)),
    [
      "export function Example() {",
      ...(setup.length > 0 ? [...indentBy(setup, 2), ""] : []),
      "  return (",
      `    <MotionProvider ${providerProps.join(" ")}>`,
      ...indentBy([...(leading ? printElement(leading, 6, width) : []), ...content], 6),
      "    </MotionProvider>",
      "  );",
      "}",
    ].join("\n"),
    "",
  ]
    .join("\n\n")
    .replace(/\n\n$/u, "\n");
}

export interface CodeLine {
  /** Says something that the default example does not. */
  readonly changed: boolean;
  readonly text: string;
}

/** The code line by line, for showing what the settings have changed in it. */
export function getPlaygroundCodeLines(state: PlaygroundState, width: number): readonly CodeLine[] {
  const print = (shown: PlaygroundState) =>
    generatePlaygroundCode(shown, state.codeMode, width).trimEnd().split("\n");
  const known = new Set(print(getDefaultPlaygroundState(state.component)));

  return print(state).map((text) => ({
    // Tags and brackets only move to lines of their own when an element gets longer.
    changed: !known.has(text) && !/^\s*(?:<\/?\w+>?|[\])}>;,/({]+)$/u.test(text),
    text,
  }));
}

export function getPlaygroundInstallCommand(
  state: PlaygroundState,
  mode: PlaygroundCodeMode = state.codeMode,
): string {
  return getInstallCommand(
    mode === "copy-source"
      ? getInstallPlan(state.component, "copy-source")
      : getInstallPlan(state.component, "package"),
  );
}
