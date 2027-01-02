import type { ComponentSlug } from "easecraft-registry";

import { getPlaygroundHref } from "./playground-persistence";

/** The way in from a component's page. It opens that component with its default example. */
export function PlaygroundLink({ component }: { readonly component: ComponentSlug }) {
  return (
    <a className="doc-button doc-button-primary" href={getPlaygroundHref(component)}>
      Open in Playground
    </a>
  );
}
