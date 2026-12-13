import type { Run } from "./run.ts";

export const PRACTICE = "#/practice";

export const isHome = (hash: string) => ["", "#", "#/"].includes(hash);

/** `home`, `words`, `settings`, `summary` or `quiz:<index>`. */
export function screenFor(
  hash: string,
  run: Pick<Run, "index" | "queue"> | null,
): string {
  if (hash === "#/words" || hash === "#/settings") return hash.slice(2);
  if (hash !== PRACTICE || !run) return "home";
  return run.index < run.queue.length ? `quiz:${run.index}` : "summary";
}

/**
 * The hash is the only routing: reload and the back button just work. An entry
 * opened from the start page is marked, so that leaving it can go back rather
 * than add another.
 */
export function subscribe(onChange: () => void) {
  const change = (event: HashChangeEvent) => {
    if (isHome(new URL(event.oldURL).hash) && !isHome(location.hash)) {
      history.replaceState({ fromHome: true }, "");
    }
    onChange();
  };
  addEventListener("hashchange", change);
  addEventListener("popstate", onChange);
  return () => {
    removeEventListener("hashchange", change);
    removeEventListener("popstate", onChange);
  };
}

export function openPractice() {
  if (location.hash !== PRACTICE) {
    history.pushState({ fromHome: true }, "", PRACTICE);
  }
}

export function goHome() {
  if (history.state?.fromHome) history.back();
  else location.replace("#/");
}
