/*
 * Writes the generated code the way Prettier would, so that it fits in wherever it is pasted. A test
 * compares the two. Every function returns lines without the indentation they will get later, and
 * takes that as `indent` to know how much room is left.
 */

/** What Prettier allows in a line unless someone sets it otherwise. */
export const standardWidth = 80;

/** An object literal, as the code of each value by its name. */
export type Entries = readonly (readonly [key: string, code: string])[];

export interface Element {
  readonly children?: readonly Child[];
  readonly name: string;
  readonly props?: readonly Prop[];
}

/**
 * A prop with its value. Strings are code that is already laid out, quotes or braces included.
 * Objects and elements break into lines when they get too long.
 */
export type Prop = readonly [
  name: string,
  value: string | { readonly element: Element } | { readonly entries: Entries },
];

/** Text wraps, and code is already laid out. */
export type Child =
  { readonly code: string } | { readonly element: Element } | { readonly text: string };

/** A constant that holds a list of objects. */
export interface List {
  readonly entries: readonly Entries[];
  readonly name: string;
  readonly satisfies?: string;
  readonly type?: string;
}

export const indentBy = (lines: readonly string[], by: number) =>
  lines.map((line) => (line === "" ? line : " ".repeat(by) + line));

const count = (text: string, character: string) => text.split(character).length - 1;

/** A string in code. */
export function quote(text: string): string {
  const escaped = JSON.stringify(text).slice(1, -1).replaceAll('\\"', '"');

  return count(text, '"') > count(text, "'")
    ? `'${escaped.replaceAll("'", "\\'")}'`
    : `"${escaped.replaceAll('"', '\\"')}"`;
}

/** A string as the value of a prop. */
export function attribute(text: string): string {
  if (/[\\\n\r\t]/u.test(text)) {
    return `{${quote(text)}}`;
  }

  const safe = text.replace(/&(?=#?\w+;)/gu, "&amp;");

  return count(text, '"') > count(text, "'")
    ? `'${safe.replaceAll("'", "&apos;")}'`
    : `"${safe.replaceAll('"', "&quot;")}"`;
}

/** Text between tags. Anything that JSX or a linter could trip over goes into an expression. */
export function words(text: string): Child {
  return text === "" || /[{}<>&'"\\]|^\s|\s$|\s\s|[\n\r\t]/u.test(text)
    ? { code: `{${quote(text)}}` }
    : { text };
}

function wrap(text: string, room: number): string[] {
  const lines: string[] = [];

  for (const word of text.split(" ")) {
    const line = lines.at(-1);

    if (line !== undefined && line.length + 1 + word.length <= room) {
      lines[lines.length - 1] = `${line} ${word}`;
    } else {
      lines.push(word);
    }
  }

  return lines;
}

const inlineObject = (entries: Entries) =>
  `{ ${entries.map(([key, code]) => `${key}: ${code}`).join(", ")} }`;

/** The entries of an object on lines of their own. Long strings move below all but short names. */
function objectLines(entries: Entries, indent: number, width: number): string[] {
  return entries.flatMap(([key, code]) => {
    const line = `${key}: ${code},`;

    return key.length > 4 && /^["']/u.test(code) && indent + line.length > width
      ? [`${key}:`, `  ${code},`]
      : [line];
  });
}

/** An element on a single line, if nothing in it has lines of its own. */
function inlineElement({ children, name, props = [] }: Element): string {
  const opening = [
    `<${name}`,
    ...props.map(([prop, value]) =>
      typeof value === "string"
        ? `${prop}=${value}`
        : `${prop}={${"entries" in value ? inlineObject(value.entries) : inlineElement(value.element)}}`,
    ),
  ].join(" ");

  return children ? `${opening}>${children.map(inlineChild).join("")}</${name}>` : `${opening} />`;
}

const inlineChild = (child: Child) =>
  "text" in child ? child.text : "code" in child ? child.code : inlineElement(child.element);

function printProp([name, value]: Prop, indent: number, width: number): string[] {
  if (typeof value === "string") {
    return `${name}=${value}`.split("\n");
  }

  const inline = "entries" in value ? inlineObject(value.entries) : inlineElement(value.element);
  const line = `${name}={${inline}}`;

  if (indent + line.length <= width) {
    return [line];
  }

  return "entries" in value
    ? [`${name}={{`, ...indentBy(objectLines(value.entries, indent + 2, width), 2), "}}"]
    : [`${name}={`, ...indentBy(printElement(value.element, indent + 2, width), 2), "}"];
}

function printChild(child: Child, indent: number, width: number): string[] {
  return "text" in child
    ? wrap(child.text, width - indent)
    : "code" in child
      ? child.code.split("\n")
      : printElement(child.element, indent, width);
}

/** An element with its props and children, on one line if everything fits. */
export function printElement(element: Element, indent: number, width: number): string[] {
  const { children, name, props = [] } = element;
  const fits = (line: string) => !line.includes("\n") && indent + line.length <= width;
  const inline = inlineElement(element);
  const plain = !children || (children.length === 1 && props.length < 2);

  if (fits(inline) && plain) {
    return [inline];
  }

  const opening = inlineElement({ name, props }).replace(/ \/>$/u, children ? ">" : " />");

  return [
    ...(fits(opening)
      ? [opening]
      : [
          `<${name}`,
          ...indentBy(
            props.flatMap((prop) => printProp(prop, indent + 2, width)),
            2,
          ),
          children ? ">" : "/>",
        ]),
    ...(children
      ? [
          ...indentBy(
            children.flatMap((child) => printChild(child, indent + 2, width)),
            2,
          ),
          `</${name}>`,
        ]
      : []),
  ];
}

export function printList({ entries, name, satisfies, type }: List, width: number): string {
  const start = `const ${name}${type ? `: ${type}` : ""} = [`;
  const end = `]${satisfies ? ` satisfies ${satisfies}` : ""};`;
  const [only] = entries;
  const line = only && entries.length === 1 ? start + inlineObject(only) + end : undefined;

  if (line && line.length <= width) {
    return line;
  }

  return [
    start,
    ...indentBy(
      entries.flatMap((entry) => {
        const inline = `${inlineObject(entry)},`;

        return 2 + inline.length <= width
          ? [inline]
          : ["{", ...indentBy(objectLines(entry, 4, width), 2), "},"];
      }),
      2,
    ),
    end,
  ].join("\n");
}

/** A constant that holds an object of objects. */
export function printGroups(
  name: string,
  groups: readonly (readonly [key: string, entries: Entries])[],
  satisfies: string,
  width: number,
): string {
  return [
    `const ${name} = {`,
    ...groups.flatMap(([key, entries]) => {
      const inline = `  ${key}: ${inlineObject(entries)},`;

      return inline.length <= width
        ? [inline]
        : [`  ${key}: {`, ...indentBy(objectLines(entries, 4, width), 4), "  },"];
    }),
    `} satisfies ${satisfies};`,
  ].join("\n");
}

export function printImport(names: readonly string[], from: string, width: number): string {
  const line = `import { ${names.join(", ")} } from "${from}";`;

  return line.length <= width || names.length === 1
    ? line
    : ["import {", ...names.map((name) => `  ${name},`), `} from "${from}";`].join("\n");
}
