// The adjustable learning rules and other fixed lists. Pure, so the client can
// use them too.
import type { Settings, WordClass } from "./types.ts";

export const WORD_CLASSES: readonly WordClass[] = [
  "noun",
  "v",
  "adj",
  "adv",
  "pron",
  "num",
  "prep",
  "conj",
  "interj",
  "art",
];

export const DEFAULT_SETTINGS: Settings = {
  learnedAfter: 2,
  typedAfter: 2,
  reverseAfter: 2,
  gaps: [1, 3, 7, 14, 30],
  acceptMissingAccent: true,
  acceptMissingArticle: true,
  acceptSynonyms: true,
  typoRetry: true,
  repeatMissed: true,
};

export const MAX_STREAK = 20;
export const MAX_STEPS = 10;
export const MAX_GAP = 365;

const within = (value: unknown, max: number) =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= max;

const CHECKS: Record<keyof Settings, (value: unknown) => boolean> = {
  learnedAfter: (v) => within(v, MAX_STREAK),
  typedAfter: (v) => within(v, MAX_STREAK),
  reverseAfter: (v) => within(v, MAX_STREAK),
  // At least a day, or a result sent twice would be counted twice.
  gaps: (v) =>
    Array.isArray(v) &&
    v.length >= 1 &&
    v.length <= MAX_STEPS &&
    v.every((days) => within(days, MAX_GAP)),
  acceptMissingAccent: (v) => typeof v === "boolean",
  acceptMissingArticle: (v) => typeof v === "boolean",
  acceptSynonyms: (v) => typeof v === "boolean",
  typoRetry: (v) => typeof v === "boolean",
  repeatMissed: (v) => typeof v === "boolean",
};

export const SETTING_KEYS = Object.keys(CHECKS) as (keyof Settings)[];

export const isValid = (key: keyof Settings, value: unknown) =>
  CHECKS[key](value);

/** What is wrong with a full set of settings, or `null` if nothing is. */
export function settingsError(value: unknown): string | null {
  const given = (value ?? {}) as Record<string, unknown>;
  const key = SETTING_KEYS.find((name) => !isValid(name, given[name]));
  if (!key) return null;
  if (key === "gaps") {
    return `Use 1 to ${MAX_STEPS} review steps of 1 to ${MAX_GAP} days each.`;
  }
  if (typeof DEFAULT_SETTINGS[key] === "number") {
    return `Correct in a row must be a whole number from 1 to ${MAX_STREAK}.`;
  }
  return `${key} must be on or off.`;
}
