import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  defaultMotionTokens,
  resolveMotionTokens,
  type MotionTokenOverrides,
  type MotionTokens,
} from "easecraft-tokens";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export type ReducedMotionMode = "system" | "always" | "never";

export interface MotionProviderProps {
  readonly children: ReactNode;
  readonly reducedMotion?: ReducedMotionMode;
  readonly tokens?: MotionTokenOverrides;
}

export interface MotionConfig {
  readonly reducedMotion: boolean;
  readonly reducedMotionMode: ReducedMotionMode;
  readonly tokens: MotionTokens;
}

interface MotionContextValue {
  readonly reducedMotionMode: ReducedMotionMode;
  readonly tokens: MotionTokens;
}

const MotionContext = createContext<MotionContextValue | null>(null);

/**
 * Runs before the browser paints, so that nothing shows its final state before it starts to move.
 * No effect runs on the server, but React 18 logs a warning there for layout effects.
 */
export const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function getMediaQueryList(): MediaQueryList | undefined {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return undefined;
  }

  return window.matchMedia(REDUCED_MOTION_QUERY);
}

function getSystemReducedMotion(): boolean {
  return getMediaQueryList()?.matches ?? false;
}

function getNonReducedMotion(): false {
  return false;
}

function subscribeToNothing(): () => void {
  return () => undefined;
}

function subscribeToSystemReducedMotion(onStoreChange: () => void): () => void {
  const mediaQueryList = getMediaQueryList();

  if (!mediaQueryList) {
    return () => undefined;
  }

  mediaQueryList.addEventListener("change", onStoreChange);

  return () => {
    mediaQueryList.removeEventListener("change", onStoreChange);
  };
}

/**
 * Gives back the same object for as long as the values stay the same. All motion starts over when
 * the tokens change, and tokens that are written inline are a new object on every render.
 */
function useResolvedTokens(overrides: MotionTokenOverrides | undefined): MotionTokens {
  const resolved = useMemo(() => resolveMotionTokens(overrides), [overrides]);
  const [tokens, setTokens] = useState(resolved);

  if (tokens !== resolved && JSON.stringify(tokens) !== JSON.stringify(resolved)) {
    setTokens(resolved);
  }

  return tokens;
}

export function MotionProvider({
  children,
  reducedMotion = "system",
  tokens,
}: MotionProviderProps) {
  const resolvedTokens = useResolvedTokens(tokens);
  const contextValue = useMemo<MotionContextValue>(
    () => ({ reducedMotionMode: reducedMotion, tokens: resolvedTokens }),
    [reducedMotion, resolvedTokens],
  );

  return <MotionContext.Provider value={contextValue}>{children}</MotionContext.Provider>;
}

export function useMotionSnapshot() {
  const contextValue = useContext(MotionContext);
  const reducedMotionMode = contextValue?.reducedMotionMode ?? "system";
  const system = reducedMotionMode === "system";
  // Animation effects must distinguish hydration from a real no-preference snapshot.
  const systemReducedMotion = useSyncExternalStore<boolean | undefined>(
    system ? subscribeToSystemReducedMotion : subscribeToNothing,
    system ? getSystemReducedMotion : getNonReducedMotion,
    system ? () => undefined : getNonReducedMotion,
  );

  return {
    reducedMotion: system ? systemReducedMotion : reducedMotionMode === "always",
    reducedMotionMode,
    tokens: contextValue?.tokens ?? defaultMotionTokens,
  };
}

export function useMotionConfig(): MotionConfig {
  const { reducedMotion = false, reducedMotionMode, tokens } = useMotionSnapshot();

  return useMemo(
    () => ({ reducedMotion, reducedMotionMode, tokens }),
    [reducedMotion, reducedMotionMode, tokens],
  );
}

export function useReducedMotion(): boolean {
  return useMotionConfig().reducedMotion;
}
