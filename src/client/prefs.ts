import type { Mode } from "../server/types.ts";

export type Prefs = { levels: number[]; mode: Mode; count: number };

export const PRESETS = [5, 10, 20];
export const MAX_COUNT = 100;
const DEFAULTS: Prefs = { levels: [1], mode: "mixed", count: 10 };
const KEY = "prefs";

export function parsePrefs(stored: string | null): Prefs {
  try {
    const value = JSON.parse(stored ?? "") as Partial<Prefs>;
    const levels = value.levels?.filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= 10,
    );
    const { count, mode } = value;
    return {
      levels: levels?.length ? levels : DEFAULTS.levels,
      mode: mode === "choice" || mode === "typing" ? mode : DEFAULTS.mode,
      count:
        typeof count === "number" &&
        Number.isInteger(count) &&
        count >= 1 &&
        count <= MAX_COUNT
          ? count
          : DEFAULTS.count,
    };
  } catch {
    return DEFAULTS;
  }
}

// Storage can be missing or refuse, for example in private browsing.
export function loadPrefs(): Prefs {
  try {
    return parsePrefs(localStorage.getItem(KEY));
  } catch {
    return DEFAULTS;
  }
}

export function savePrefs(prefs: Prefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // The choice just isn't remembered.
  }
}
