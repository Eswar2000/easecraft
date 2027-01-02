/**
 * The documentation's own theme. The published packages know nothing about it: consumers set
 * `--easecraft-*` variables themselves (docs/adr/0006).
 *
 * `<html data-theme>` names the theme on show, and the colors for it are in
 * design-system/tokens.css. `<html data-theme-preference>` names what the visitor chose, which
 * can also be "system".
 */

export const themes = ["light", "dark"] as const;
export type Theme = (typeof themes)[number];

export const themePreferences = [...themes, "system"] as const;
export type ThemePreference = (typeof themePreferences)[number];

/** Kept apart from the playground's storage, so neither can reset the other. */
export const themeStorageKey = "easecraft:theme";

/** What the browser paints around the page. A test holds these to --color-page. */
export const themePageColors: Readonly<Record<Theme, string>> = {
  light: "#f5f5f0",
  dark: "#141413",
};

const darkQuery = "(prefers-color-scheme: dark)";

/**
 * Runs in `<head>` before the first paint, so the page never shows the wrong theme. It repeats
 * readThemePreference and applyTheme below because no module has loaded yet; theme.test.tsx holds
 * the two to the same result.
 */
export const themeScript = `(()=>{let p="system";try{const s=localStorage.getItem("${themeStorageKey}");if("${themes.join(" ")}".split(" ").includes(s))p=s}catch{}const t=p==="system"?matchMedia("${darkQuery}").matches?"dark":"light":p;const d=document.documentElement.dataset;d.theme=t;d.themePreference=p;const m=document.createElement("meta");m.name="theme-color";m.content=({${themes.map((theme) => `${theme}:"${themePageColors[theme]}"`).join()}})[t];document.head.append(m)})()`;

function isTheme(value: string | null): value is Theme {
  return themes.some((theme) => theme === value);
}

// Holds the choice for this page when the browser refuses to store it.
let unsaved: ThemePreference | undefined;
const listeners = new Set<() => void>();

export function readThemePreference(): ThemePreference {
  if (unsaved) return unsaved;
  try {
    const stored = window.localStorage.getItem(themeStorageKey);
    return isTheme(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function getDarkQuery() {
  return typeof window.matchMedia === "function" ? window.matchMedia(darkQuery) : undefined;
}

function applyTheme() {
  const preference = readThemePreference();
  const theme = preference === "system" ? (getDarkQuery()?.matches ? "dark" : "light") : preference;
  const root = document.documentElement;

  root.setAttribute("data-theme", theme);
  root.setAttribute("data-theme-preference", preference);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", themePageColors[theme]);
  for (const listener of listeners) listener();
}

/** System is the absence of a choice, so it clears the stored one. */
export function setThemePreference(preference: ThemePreference) {
  try {
    if (preference === "system") window.localStorage.removeItem(themeStorageKey);
    else window.localStorage.setItem(themeStorageKey, preference);
    unsaved = undefined;
  } catch {
    unsaved = preference;
  }
  applyTheme();
}

/** Follows the operating system, other tabs, and pages the Back button brings back from memory. */
export function subscribeToTheme(listener: () => void) {
  const onStorage = ({ key }: StorageEvent) => {
    if (key === themeStorageKey || key === null) applyTheme();
  };
  const onPageShow = ({ persisted }: PageTransitionEvent) => {
    if (persisted) applyTheme();
  };
  const query = getDarkQuery();

  listeners.add(listener);
  query?.addEventListener("change", applyTheme);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", onPageShow);
  return () => {
    listeners.delete(listener);
    query?.removeEventListener("change", applyTheme);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
  };
}
