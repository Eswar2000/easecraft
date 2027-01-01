"use client";

import { isComponentSlug, type ComponentSlug } from "easecraft-registry";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";

import { catalog, changes, findComponents, type ChangeFilter } from "./explorer/catalog";
import "./explorer/explorer.css";
import { Stage, type Pace } from "./explorer/stage";
import { SiteHeader } from "./site-header";

const filters: readonly { readonly id: ChangeFilter; readonly label: string }[] = [
  { id: "all", label: "All" },
  ...changes,
];

function subscribeToHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => {
    window.removeEventListener("hashchange", notify);
  };
}

/** What the plain address opens. */
const firstComponent: ComponentSlug = "text-reveal";

const readHash = () => window.location.hash.slice(1);
const readServerHash = () => "";

/** Up to this width a stage opens under its own row, not beside the index. */
function isStacked() {
  return (
    typeof window.matchMedia === "function" && window.matchMedia("(max-width: 1040px)").matches
  );
}

export function ComponentExplorer() {
  // The URL names the open component, so shared links, Back and Forward work. Any other fragment,
  // such as #motion-policy, leaves the open one as it is.
  const hash = useSyncExternalStore(subscribeToHash, readHash, readServerHash);
  const [followedHash, setFollowedHash] = useState("");
  const [selected, setSelected] = useState<ComponentSlug>(firstComponent);
  const [query, setQuery] = useState("");
  const [change, setChange] = useState<ChangeFilter>("all");
  const [pace, setPace] = useState<Pace>({ reducedMotion: false, slowMotion: false });
  const openRow = useRef<HTMLAnchorElement>(null);
  const pressedAt = useRef<number>(undefined);

  const matches = findComponents(query, change);

  if (hash !== followedHash) {
    const next = hash === "" ? firstComponent : hash;
    setFollowedHash(hash);
    if (isComponentSlug(next)) {
      setSelected(next);
      if (!matches.some(({ slug }) => slug === next)) {
        setQuery("");
        setChange("all");
      }
    }
  }

  const filter = (nextQuery: string, nextChange: ChangeFilter) => {
    const next = findComponents(nextQuery, nextChange);
    const [first] = next;
    setQuery(nextQuery);
    setChange(nextChange);
    pressedAt.current = undefined;

    // Keep the open component while it still matches. Otherwise open the first that does.
    if (first && !next.some(({ slug }) => slug === selected)) {
      setSelected(first.slug);
      window.history.replaceState(null, "", `#${first.slug}`);
    }
  };

  useLayoutEffect(() => {
    const row = openRow.current;
    const top = pressedAt.current;
    pressedAt.current = undefined;

    if (row && top !== undefined && isStacked()) {
      // A stage further up has just closed. Hold the pressed row still, then bring it to the top.
      window.scrollBy({ behavior: "instant", top: row.getBoundingClientRect().top - top });
      row.scrollIntoView({ block: "start" });
    }
  }, [selected]);

  useEffect(() => {
    if (!isComponentSlug(readHash()) || !isStacked()) {
      return undefined;
    }

    // A shared link can open a row below the fold.
    const frame = requestAnimationFrame(() => {
      openRow.current?.scrollIntoView({ block: "start" });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  const groups = changes
    .map(({ heading, id }) => ({
      components: matches.filter((component) => component.change === id),
      heading,
      id,
    }))
    .filter(({ components }) => components.length > 0);
  const openComponent = matches.find(({ slug }) => slug === selected);

  return (
    <div className="site-shell doc-page explorer">
      <SiteHeader page="components" />

      <main className="doc-main">
        <section aria-labelledby="page-title" className="doc-header" id="components">
          <h1 className="doc-title" id="page-title">
            Motion that shows what changed
          </h1>
          <p className="doc-lead">
            React components, grouped by the change they explain. Pick one and try it.
          </p>
        </section>

        <section
          aria-label="Component explorer"
          className="sheet"
          style={{ "--rows": 1 + groups.length + matches.length } as CSSProperties}
        >
          <div className="sheet-tools">
            <label>
              <span className="visually-hidden">Search components</span>
              <input
                className="sheet-search"
                placeholder="Search by name or purpose"
                type="search"
                value={query}
                onChange={(event) => {
                  filter(event.currentTarget.value, change);
                }}
              />
            </label>
            <div aria-label="Filter by what happens" className="doc-segmented" role="group">
              {filters.map(({ id, label }) => (
                <button
                  aria-pressed={id === change}
                  key={id}
                  type="button"
                  onClick={() => {
                    filter(query, id);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="visually-hidden" role="status">
              {matches.length < catalog.length &&
                `${matches.length.toString()} of ${catalog.length.toString()} components match. `}
              {openComponent && `${openComponent.name} is open.`}
            </p>
          </div>

          {groups.map(({ components, heading, id }) => (
            <section aria-labelledby={`${id}-title`} className="sheet-group" key={id}>
              <h2 id={`${id}-title`}>{heading}</h2>
              <ul>
                {components.map((component) => {
                  const isOpen = component === openComponent;

                  return (
                    <li key={component.slug}>
                      <a
                        aria-current={isOpen ? "true" : undefined}
                        className="sheet-row"
                        href={`#${component.slug}`}
                        ref={isOpen ? openRow : undefined}
                        onClick={(event) => {
                          pressedAt.current = isOpen
                            ? undefined
                            : event.currentTarget.getBoundingClientRect().top;
                        }}
                      >
                        <strong>{component.name}</strong> <span>{component.does}</span>
                      </a>
                      {isOpen && <Stage component={component} pace={pace} onPaceChange={setPace} />}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {matches.length === 0 && (
            <div className="sheet-empty">
              <p className="doc-section-title">Nothing here matches “{query.trim()}”.</p>
              <p>Search for a name, or for what should happen: “opens”, “list”, “number”.</p>
              <button
                className="doc-button doc-button-primary"
                type="button"
                onClick={() => {
                  filter("", "all");
                }}
              >
                Show every component
              </button>
            </div>
          )}
        </section>

        <section aria-labelledby="policy-title" className="doc-section" id="motion-policy">
          <h2 className="doc-section-title" id="policy-title">
            Motion policy
          </h2>
          <dl className="doc-notes">
            <div>
              <dt>Arriving explains what is new</dt>
              <dd>
                Whatever appears travels a short way into place, so it is clear where to look.
              </dd>
            </div>
            <div>
              <dt>Leaving finishes first</dt>
              <dd>
                What leaves stays on screen until its exit is over. If it had focus, focus moves on
                to something that stays.
              </dd>
            </div>
            <div>
              <dt>Changing your mind is fine</dt>
              <dd>
                Press again halfway. Motion follows the latest state, and nothing is left behind.
              </dd>
            </div>
            <div>
              <dt>Less motion keeps the meaning</dt>
              <dd>
                When the system asks for less motion, every change happens at once. Try it with the
                Reduce motion switch.
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="documentation-title" className="doc-section">
          <h2 className="doc-section-title" id="documentation-title">
            Straight to the docs
          </h2>
          <ul className="docs-index">
            {catalog.map(({ docsPath, name, slug }) => (
              <li key={slug}>
                <a className="doc-link" href={docsPath}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
