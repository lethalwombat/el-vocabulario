import { type FormEvent, useCallback, useEffect, useState } from "react";
import { DEFAULT_SETTINGS, MAX_STEPS, settingsError } from "../server/rules.ts";
import type { Settings as Values } from "../server/types.ts";
import { fetchSettings, saveSettings } from "./api.ts";
import { Problem } from "./Problem.tsx";
import { PageBar } from "./TopBar.tsx";

type Threshold = "learnedAfter" | "typedAfter" | "reverseAfter";
type Switch =
  | "acceptMissingAccent"
  | "acceptMissingArticle"
  | "acceptSynonyms"
  | "typoRetry"
  | "repeatMissed";

const THRESHOLDS: [Threshold, string][] = [
  ["learnedAfter", "Counts as learned"],
  ["typedAfter", "Typed in Mixed mode"],
  ["reverseAfter", "Asked English → Spanish"],
];
const SWITCHES: [Switch, string][] = [
  ["acceptMissingAccent", "Accept a missing accent"],
  ["acceptMissingArticle", "Accept a missing article"],
  ["acceptSynonyms", "Accept another word with the same meaning"],
  ["typoRetry", "Retry after a one-letter typo"],
  ["repeatMissed", "Repeat missed words in the session"],
];

/** Numbers are kept as text, so that a field can be empty while typing. */
type Draft = Pick<Values, Switch> &
  Record<Threshold, string> & { gaps: { key: number; days: string }[] };

const PLACEHOLDERS = [1, 2, 3, 4, 5, 6, 7];

let nextKey = 0;
const step = (days: string) => ({ key: nextKey++, days });
const digits = (text: string) => text.replace(/\D/g, "").slice(0, 3);

const toDraft = (values: Values): Draft => ({
  ...values,
  learnedAfter: String(values.learnedAfter),
  typedAfter: String(values.typedAfter),
  reverseAfter: String(values.reverseAfter),
  gaps: values.gaps.map((days) => step(String(days))),
});

const fromDraft = (draft: Draft): Values => ({
  ...draft,
  learnedAfter: Number(draft.learnedAfter),
  typedAfter: Number(draft.typedAfter),
  reverseAfter: Number(draft.reverseAfter),
  gaps: draft.gaps.map((gap) => Number(gap.days)),
});

type Props = {
  /** Sends unsaved answers, so that they are scheduled by the old rules. */
  flush: () => Promise<void>;
};

export function Settings({ flush }: Props) {
  const [draft, setDraft] = useState<Draft>();
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");

  const load = useCallback(() => {
    setFailed(false);
    fetchSettings().then(
      (values) => setDraft(toDraft(values)),
      () => setFailed(true),
    );
  }, []);

  useEffect(load, [load]);

  function change(next: Partial<Draft>) {
    if (!draft) return;
    setDraft({ ...draft, ...next });
    setSaved(false);
    setProblem("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const values = fromDraft(draft);
    const error = settingsError(values);
    setSaved(false);
    setProblem(error ?? "");
    if (error) return;
    setSaving(true);
    try {
      await flush();
      await saveSettings(values);
      setSaved(true);
    } catch {
      setProblem("Couldn’t save. Check your connection and try again.");
    }
    setSaving(false);
  }

  return (
    <div className="screen">
      <PageBar title="Settings" />
      {failed && (
        <Problem message="Couldn’t load the settings." onRetry={load} />
      )}
      {!failed && !draft && (
        <div className="settings-ph" aria-busy="true">
          {PLACEHOLDERS.map((n) => (
            <span key={n} className="ph" />
          ))}
        </div>
      )}
      {draft && (
        <form className="settings" noValidate onSubmit={save}>
          <fieldset disabled={saving}>
            <legend>Learning</legend>
            <p className="hint">Correct answers in a row before a word:</p>
            {THRESHOLDS.map(([key, name]) => (
              <label key={key} className="setting">
                <span>{name}</span>
                <input
                  className="control number"
                  inputMode="numeric"
                  value={draft[key]}
                  onChange={(e) => change({ [key]: digits(e.target.value) })}
                />
              </label>
            ))}
          </fieldset>
          <fieldset disabled={saving}>
            <legend>Reviews</legend>
            <p className="hint">
              Days until the next review after 1, 2, 3 and more correct in a
              row. The first also applies after a miss, and the last repeats.
              Words already scheduled keep their date.
            </p>
            {draft.gaps.map((gap, i) => (
              <div key={gap.key} className="setting">
                <label htmlFor={`gap-${gap.key}`}>Step {i + 1}, days</label>
                <input
                  id={`gap-${gap.key}`}
                  className="control number"
                  inputMode="numeric"
                  value={gap.days}
                  onChange={(e) =>
                    change({
                      gaps: draft.gaps.map((other) =>
                        other.key === gap.key
                          ? { ...other, days: digits(e.target.value) }
                          : other,
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  className="secondary"
                  aria-label={`Remove step ${i + 1}`}
                  disabled={draft.gaps.length === 1}
                  onClick={() =>
                    change({
                      gaps: draft.gaps.filter((other) => other.key !== gap.key),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="secondary"
              disabled={draft.gaps.length >= MAX_STEPS}
              onClick={() =>
                change({
                  gaps: [...draft.gaps, step(draft.gaps.at(-1)?.days ?? "1")],
                })
              }
            >
              Add step
            </button>
          </fieldset>
          <fieldset disabled={saving}>
            <legend>Answering</legend>
            {SWITCHES.map(([key, name]) => (
              <label key={key} className="setting">
                <span>{name}</span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={draft[key]}
                  aria-checked={draft[key]}
                  onChange={(e) => change({ [key]: e.target.checked })}
                />
              </label>
            ))}
          </fieldset>
          {problem && <Problem message={problem} />}
          <p className="hint" role="status">
            {saved && "Saved"}
          </p>
          <button type="submit" className="primary" disabled={saving}>
            Save
          </button>
          <button
            type="button"
            className="secondary"
            disabled={saving}
            onClick={() => change(toDraft(DEFAULT_SETTINGS))}
          >
            Reset to defaults
          </button>
        </form>
      )}
    </div>
  );
}
