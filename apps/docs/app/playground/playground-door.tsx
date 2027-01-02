"use client";

import { useEffect } from "react";

import {
  decodePlaygroundStorage,
  encodePlaygroundSearchParams,
  playgroundStorageKey,
} from "./playground-persistence";

/** The playground opens with a component. Without one, people go on where they were, or choose. */
function getWayIn(): string {
  if (new URLSearchParams(window.location.search).has("component")) {
    return "/#components";
  }

  try {
    const session = decodePlaygroundStorage(window.localStorage.getItem(playgroundStorageKey));

    if (session) {
      return `/playground?${encodePlaygroundSearchParams(session).toString()}`;
    }
  } catch {
    // Without storage there is no session to go back to.
  }

  return "/#components";
}

function leave(href: string) {
  window.location.replace(href);
}

export function PlaygroundDoor({ onLeave = leave }: { readonly onLeave?: (href: string) => void }) {
  useEffect(() => {
    onLeave(getWayIn());
  }, [onLeave]);

  return (
    <main className="doc-main">
      <section aria-labelledby="playground-title" className="doc-header">
        <h1 className="doc-title" id="playground-title">
          Playground
        </h1>
        <div className="doc-intro">
          <p className="doc-lead">
            It opens with a component. Choose one, then press “Open in Playground” on its page.
          </p>
          <a className="doc-button doc-button-primary" href="/#components">
            See the components
          </a>
        </div>
      </section>
    </main>
  );
}
