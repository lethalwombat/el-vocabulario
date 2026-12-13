import type { Settings as Values } from "../server/types.ts";

type Threshold = "learnedAfter" | "typedAfter" | "reverseAfter";

/** A review step. `added` since the settings were loaded. */
export type Step = { key: number; days: string; added: boolean };

/** Numbers are kept as text, so that a field can be empty while typing. */
export type Draft = Omit<Values, Threshold | "gaps"> &
  Record<Threshold, string> & { gaps: Step[] };

let nextKey = 0;
export const step = (days: string, added = false): Step => ({
  key: nextKey++,
  days,
  added,
});

export const toDraft = (values: Values): Draft => ({
  ...values,
  learnedAfter: String(values.learnedAfter),
  typedAfter: String(values.typedAfter),
  reverseAfter: String(values.reverseAfter),
  gaps: values.gaps.map((days) => step(String(days))),
});

export const fromDraft = (draft: Draft): Values => ({
  ...draft,
  learnedAfter: Number(draft.learnedAfter),
  typedAfter: Number(draft.typedAfter),
  reverseAfter: Number(draft.reverseAfter),
  gaps: draft.gaps.map((gap) => Number(gap.days)),
});

/** The draft without the steps that were removed. */
export const without = (draft: Draft, removed: number[]): Draft => ({
  ...draft,
  gaps: draft.gaps.filter((gap) => !removed.includes(gap.key)),
});

/** Whether saving the draft would change what is stored. */
export function hasChanges(draft: Draft, stored: Values): boolean {
  const next = fromDraft(draft);
  return (Object.keys(stored) as (keyof Values)[]).some(
    (key) => String(next[key]) !== String(stored[key]),
  );
}
