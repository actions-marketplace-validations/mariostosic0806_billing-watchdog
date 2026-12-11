import { useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";
export type MotionMode = "normal" | "calm";

export interface ThemeSnapshot {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  motionMode: MotionMode;
  calmMotion: boolean;
}

const THEME_STORAGE_KEY = "bw_theme";
const MOTION_STORAGE_KEY = "bw_motion";

const listeners = new Set<() => void>();
let initialized = false;
let currentSnapshot: ThemeSnapshot = {
  preference: "system",
  resolved: "light",
  motionMode: "normal",
  calmMotion: false,
};

function safeGetStorage(key: string): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage failures in sandboxed or private browsing contexts.
  }
}

function prefersSystemDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function prefersSystemReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readStoredPreference(): ThemePreference {
  const raw = safeGetStorage(THEME_STORAGE_KEY);
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "system";
}

function readStoredMotionMode(): MotionMode {
  return safeGetStorage(MOTION_STORAGE_KEY) === "calm" ? "calm" : "normal";
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === "light" || preference === "dark") {
    return preference;
  }
  return prefersSystemDark() ? "dark" : "light";
}

function applyDomState(resolved: ResolvedTheme, motionMode: MotionMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  if (motionMode === "calm") {
    root.dataset.motion = "calm";
  } else {
    delete root.dataset.motion;
  }
}

function recomputeAndNotify(preference: ThemePreference, motionMode: MotionMode): ThemeSnapshot {
  const resolved = resolveTheme(preference);
  applyDomState(resolved, motionMode);
  const calmMotion = motionMode === "calm" || prefersSystemReducedMotion();

  if (
    currentSnapshot.preference !== preference ||
    currentSnapshot.resolved !== resolved ||
    currentSnapshot.motionMode !== motionMode ||
    currentSnapshot.calmMotion !== calmMotion
  ) {
    currentSnapshot = {
      preference,
      resolved,
      motionMode,
      calmMotion,
    };
    for (const listener of listeners) {
      listener();
    }
  }
  return currentSnapshot;
}

/**
 * Mandatory unified Reduced-Motion & Calm-Mode gate (Option 06 FIX-04).
 */
export function isCalmMotion(): boolean {
  if (typeof window === "undefined") return false;
  return (
    prefersSystemReducedMotion() ||
    (typeof document !== "undefined" && document.documentElement.dataset.motion === "calm")
  );
}

/**
 * Synchronous pre-mount theme & calm-motion initializer.
 * Called at the top of main.tsx before createRoot() — keeps index.html at strictly 1 bare <script>.
 * Respects OS prefers-color-scheme when bw_theme is unset ("system" default, Option 06 FIX-07).
 */
export function initThemeBeforeMount(): ThemeSnapshot {
  const preference = readStoredPreference();
  const motionMode = readStoredMotionMode();
  const snap = recomputeAndNotify(preference, motionMode);

  if (!initialized && typeof window !== "undefined" && typeof window.matchMedia === "function") {
    initialized = true;
    const colorMql = window.matchMedia("(prefers-color-scheme: dark)");
    const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleColorChange = () => {
      if (currentSnapshot.preference === "system") {
        recomputeAndNotify("system", currentSnapshot.motionMode);
      }
    };
    const handleMotionChange = () => {
      recomputeAndNotify(currentSnapshot.preference, currentSnapshot.motionMode);
    };

    if (typeof colorMql.addEventListener === "function") {
      colorMql.addEventListener("change", handleColorChange);
      motionMql.addEventListener("change", handleMotionChange);
    }
  }

  return snap;
}

export function setThemePreference(preference: ThemePreference): ThemeSnapshot {
  safeSetStorage(THEME_STORAGE_KEY, preference);
  return recomputeAndNotify(preference, currentSnapshot.motionMode);
}

export function setMotionMode(mode: MotionMode): ThemeSnapshot {
  safeSetStorage(MOTION_STORAGE_KEY, mode);
  return recomputeAndNotify(currentSnapshot.preference, mode);
}

export function toggleCalmMotion(): ThemeSnapshot {
  const next: MotionMode = currentSnapshot.motionMode === "calm" ? "normal" : "calm";
  return setMotionMode(next);
}

interface RevealOriginEvent {
  clientX?: number;
  clientY?: number;
  currentTarget?: EventTarget | null;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => {
    ready: Promise<void>;
  };
};

function getRevealOrigin(event?: RevealOriginEvent): { x: number; y: number } {
  if (typeof window === "undefined") return { x: 0, y: 0 };

  if (
    event &&
    typeof event.clientX === "number" &&
    typeof event.clientY === "number" &&
    (event.clientX > 0 || event.clientY > 0)
  ) {
    return { x: event.clientX, y: event.clientY };
  }

  if (event?.currentTarget instanceof HTMLElement) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }

  return { x: window.innerWidth - 72, y: 40 };
}

/**
 * Toggles Light <-> Dark mode with a 420ms circular clip-path View Transition reveal
 * expanding from the toggle button. Instantly swaps without animation under reduced-motion or calm mode.
 */
export function toggleThemeWithReveal(event?: RevealOriginEvent): ResolvedTheme {
  const next: ResolvedTheme = currentSnapshot.resolved === "dark" ? "light" : "dark";
  const applyNext = () => {
    setThemePreference(next);
  };

  if (typeof document === "undefined" || typeof window === "undefined" || isCalmMotion()) {
    applyNext();
    return next;
  }

  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition !== "function") {
    applyNext();
    return next;
  }

  const { x, y } = getRevealOrigin(event);
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  try {
    const transition = doc.startViewTransition(() => {
      applyNext();
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Ignore aborted view transitions.
      });
  } catch {
    applyNext();
  }

  return next;
}

export function getThemeSnapshot(): ThemeSnapshot {
  return currentSnapshot;
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useThemeState(): ThemeSnapshot {
  return useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeSnapshot);
}
