/** Where a new screen comes from. The values are styled in motion.css. */
export type Enter = "forward" | "back" | "up" | "next";

/** Screens are `home`, `words`, `settings`, `summary` and `quiz:<index>`. */
export function enterFrom(previous: string, screen: string): Enter {
  if (screen.startsWith("quiz:")) {
    return previous.startsWith("quiz:") ? "next" : "up";
  }
  if (screen === "summary") return "up";
  return screen === "home" ? "back" : "forward";
}

/**
 * Resolves when the element's own transitions and animations have ended or been
 * cancelled, at once if it has none. So that no length is repeated here.
 */
export const settled = (element: Element) =>
  Promise.allSettled(element.getAnimations().map((a) => a.finished));

const DOUBLE_TAP_MS = 300;

/** So that a double tap on an answer can't skip its feedback. */
export const isDoubleTap = (answeredAt: number, now: number) =>
  now - answeredAt < DOUBLE_TAP_MS;
