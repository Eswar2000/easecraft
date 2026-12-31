"use client";

import {
  MobileNavigationPanel,
  type MobileNavigationItem,
} from "easecraft-registry/compositions/mobile-navigation-panel";
import { ArrowUpRight, Check, Menu } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";

function getCompactQuery(): MediaQueryList | undefined {
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(max-width: 1040px)")
    : undefined;
}

function subscribeToWidth(notify: () => void) {
  const media = getCompactQuery();
  media?.addEventListener("change", notify);
  return () => {
    media?.removeEventListener("change", notify);
  };
}

function isCompact() {
  return getCompactQuery()?.matches;
}

const foundations = { id: "foundations", label: "Foundations", href: "/foundations/timeline" };
const components = { id: "components", label: "Components", href: "/" };
const componentIndex = { ...components, href: "/#components" };
const compositions = { id: "compositions", label: "Compositions", href: "/compositions" };
const playground = { id: "playground", label: "Playground", href: "/playground" };
const policy = { id: "motion-policy", label: "Motion policy", href: "/#motion-policy" };
const github = { id: "github", label: "GitHub", href: "https://github.com/Eswar2000/easecraft" };
const delivery = { id: "delivery", label: "Delivery", href: "#delivery" };
const usage = { id: "usage", label: "Usage", href: "#usage" };
const api = { id: "api", label: "API", href: "#api" };
const accessibility = { id: "accessibility", label: "Accessibility", href: "#accessibility" };

const destinations = [foundations, components, compositions, playground, policy, github];
const catalog = [components, compositions, playground, github];
const headers = {
  components: {
    label: "Primary navigation",
    status: "Foundation preview",
    links: destinations.map((item) =>
      item === components || item === policy ? { ...item, href: `#${item.id}` } : item,
    ),
    anchors: [],
  },
  compositions: {
    label: "Primary navigation",
    status: "Registry preview",
    links: catalog,
    anchors: [],
  },
  playground: {
    label: "Primary navigation",
    status: "Interactive preview",
    links: catalog,
    anchors: [],
  },
  component: {
    label: "Component navigation",
    status: "Implemented",
    links: [componentIndex],
    anchors: [delivery, api, accessibility],
  },
  composition: {
    label: "Composition navigation",
    status: "Implemented",
    links: [components, compositions],
    anchors: [delivery],
  },
  foundations: {
    label: "Foundation navigation",
    status: "Implemented",
    links: [componentIndex],
    anchors: [usage, api, accessibility],
  },
  // The internal style guide. It is reached by URL, so it has no entry in `destinations`.
  reference: {
    label: "Reference navigation",
    status: "Internal",
    links: [componentIndex],
    anchors: [
      { id: "color", label: "Color", href: "#color" },
      { id: "type", label: "Type", href: "#type" },
      { id: "shape", label: "Shape", href: "#shape" },
      { id: "states", label: "States", href: "#states" },
      { id: "surfaces", label: "Surfaces", href: "#surfaces" },
      { id: "layout", label: "Layout", href: "#layout" },
    ],
  },
};

export function SiteHeader({ page }: { readonly page: keyof typeof headers }) {
  const { label, status, links, anchors } = headers[page];
  const desktopStart = useRef<HTMLAnchorElement>(null);
  const menuOpen = useRef(false);
  const pendingHeading = useRef<HTMLElement | null>(null);

  // CSS handles the server render. Crossing to desktop unmounts any open modal and its focus trap.
  const compact = useSyncExternalStore<boolean | undefined>(
    subscribeToWidth,
    isCompact,
    () => undefined,
  );
  useEffect(() => {
    if (!compact) {
      pendingHeading.current = null;
      if (menuOpen.current) {
        menuOpen.current = false;
        desktopStart.current?.focus({ preventScroll: true });
      }
    }
  }, [compact]);

  // After a fragment jump, continue keyboard navigation at the section, not the dialog trigger.
  function focusDestination() {
    const heading = pendingHeading.current;
    pendingHeading.current = null;
    if (heading) {
      if (!heading.hasAttribute("tabindex")) {
        heading.tabIndex = -1;
        heading.addEventListener(
          "blur",
          () => {
            heading.removeAttribute("tabindex");
          },
          { once: true },
        );
      }
      heading.focus({ preventScroll: true });
    }
  }

  const items = destinations.map((destination): MobileNavigationItem => {
    const current = destination.id === page;
    return {
      ...(links.find((link) => link.id === destination.id) ?? destination),
      current,
      badge: current ? (
        <Check aria-hidden="true" size={18} />
      ) : destination === github ? (
        <ArrowUpRight aria-hidden="true" size={18} />
      ) : null,
    };
  });

  return (
    <header className="site-header">
      <a
        className="brand"
        href={page === "components" ? "#components" : "/"}
        aria-label="Easecraft component explorer"
      >
        <span className="brand-mark" aria-hidden="true">
          E
        </span>
        <span>Easecraft</span>
      </a>
      {!compact && (
        <nav aria-label={label}>
          {[...links, ...anchors].map(({ id, label, href }, index) => (
            <a
              aria-current={page !== "components" && id === page ? "page" : undefined}
              href={href}
              key={id}
              ref={index === 0 ? desktopStart : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
      )}
      <span className="release-status">{status}</span>
      {compact !== false && (
        <MobileNavigationPanel
          closeClassName="site-menu-close"
          closeLabel="Close menu"
          contentClassName="site-menu-panel"
          itemClassName="site-menu-link"
          listClassName="site-menu-list"
          onNavigate={({ href }, event) => {
            if (
              href.startsWith("#") &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey &&
              !event.altKey
            ) {
              pendingHeading.current =
                document.getElementById(href.slice(1))?.querySelector<HTMLElement>("h1, h2") ??
                null;
            }
          }}
          onOpenChange={(open) => {
            menuOpen.current = open;
          }}
          overlayClassName="site-menu-overlay"
          panelStyle={{ height: "auto", maxHeight: "100%", maxWidth: "26rem", width: "100%" }}
          positionerStyle={{
            gridTemplate: "minmax(0, 1fr) / minmax(0, 1fr)",
            placeItems: "start end",
          }}
          sectionLabelClassName="site-menu-section-label"
          sections={[
            { id: "primary", items },
            ...(anchors.length ? [{ id: "local", label: "On this page", items: anchors }] : []),
          ]}
          title="Navigation"
          trigger={
            <button
              aria-label="Open navigation menu"
              className="site-menu-trigger"
              onFocus={focusDestination}
              type="button"
            >
              Menu
              <Menu aria-hidden="true" size={18} />
            </button>
          }
        />
      )}
    </header>
  );
}
