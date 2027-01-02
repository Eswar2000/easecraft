import { getComponent } from "easecraft-registry";
import type { Metadata } from "next";

import { SiteHeader } from "../site-header";
import { PlaygroundDoor } from "./playground-door";
import {
  decodePlaygroundSearchParams,
  encodePlaygroundSearchParams,
  type PlaygroundSearchParams,
} from "./playground-persistence";
import { PlaygroundWorkbench } from "./playground-workbench";

interface PlaygroundPageProps {
  readonly searchParams: Promise<PlaygroundSearchParams>;
}

export async function generateMetadata({ searchParams }: PlaygroundPageProps): Promise<Metadata> {
  const state = decodePlaygroundSearchParams(await searchParams);
  const name = state && getComponent(state.component).name;

  return {
    title: name ? `${name} in the Playground | Easecraft` : "Playground | Easecraft",
    description: name
      ? `Tune ${name}, watch it move, and take the React code with you.`
      : "Tune Easecraft components, watch them move, and take the React code with you.",
  };
}

export default async function PlaygroundPage({ searchParams }: PlaygroundPageProps) {
  const state = decodePlaygroundSearchParams(await searchParams);

  return (
    <div className={`site-shell doc-page ${state ? "bench-page" : ""}`.trim()}>
      <SiteHeader page="playground" />
      {state ? (
        <PlaygroundWorkbench
          initialState={state}
          key={encodePlaygroundSearchParams(state).toString()}
        />
      ) : (
        <PlaygroundDoor />
      )}
    </div>
  );
}
