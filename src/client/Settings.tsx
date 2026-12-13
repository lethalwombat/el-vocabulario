import { type FormEvent, useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { DEFAULT_SETTINGS, MAX_STEPS, settingsError } from "../server/rules.ts";
import type { Settings as Values } from "../server/types.ts";
import { fetchSettings, logout, saveSettings } from "./api.ts";
import {
  type Draft,
  fromDraft,
  hasChanges,
  step,
  toDraft,
  without,
} from "./draft.ts";
import { Mark } from "./Mark.tsx";
import { settled } from "./motion.ts";
import { Problem } from "./Problem.tsx";
import { Reveal } from "./Reveal.tsx";
import { requireSignIn } from "./signin.ts";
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

const PLACEHOLDERS = [1, 2, 3, 4, 5, 6, 7];

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 3);

type Props = {
  /**
   * Sends unsaved answers, so that they are scheduled by the old rules.
   * Resolves to false if any are still unsaved.
   */
  flush: () => Promise<boolean>;
};

export function Settings({ flush }: Props) {
  const [draft, setDraft] = useState<Draft>();
  const [stored, setStored] = useState<Values>();
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");
  /** Steps that are folding away. */
  const [leaving, setLeaving] = useState<number[]>([]);

  const load = useCallback(() => {
    setFailed(false);
    fetchSettings().then(
      (values) => {
        setStored(values);
        setDraft(toDraft(values));
      },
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

  async function remove(key: number, row: Element | null) {
    // Removed for saving from now on. Only the row stays, while it folds.
    flushSync(() => {
      setLeaving((old) => [...old, key]);
      setSaved(false);
      setProblem("");
    });
    if (row) await settled(row);
    // From the latest draft, which may have changed while the row folded.
    setDraft(
      (old) =>
        old && { ...old, gaps: old.gaps.filter((gap) => gap.key !== key) },
    );
    setLeaving((old) => old.filter((other) => other !== key));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!kept) return;
    const values = fromDraft(kept);
    const error = settingsError(values);
    setSaved(false);
    setProblem(error ?? "");
    if (error) return;
    setSaving(true);
    try {
      await flush();
      await saveSettings(values);
      setStored(values);
      setSaved(true);
    } catch {
      setProblem("Couldn’t save. Check your connection and try again.");
    }
    setSaving(false);
  }

  async function signOut() {
    setProblem("");
    try {
      // While there is still a sign-in to save them with. They are only in
      // memory, so stay signed in until they are saved.
      if (!(await flush())) {
        setProblem(
          "Some answers aren’t saved yet, so you’re still signed in. Check your connection and try again.",
        );
        return;
      }
      await logout();
      void requireSignIn();
    } catch {
      setProblem("Couldn’t sign out. Check your connection and try again.");
    }
  }

  /** The draft as it is saved: a step that is folding away is already gone. */
  const kept = draft && without(draft, leaving);
  const changed = kept && stored ? hasChanges(kept, stored) : false;

  return (
    <div className="screen">
      <PageBar title="Settings" />
      <Reveal>
        {failed && (
          <Problem message="Couldn’t load the settings." onRetry={load} />
        )}
      </Reveal>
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
              <div
                key={gap.key}
                className={
                  leaving.includes(gap.key)
                    ? "fold shut"
                    : gap.added
                      ? "fold appear"
                      : "fold"
                }
                inert={leaving.includes(gap.key)}
              >
                <div>
                  <div className="setting">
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
                      disabled={kept?.gaps.length === 1}
                      onClick={(e) =>
                        void remove(gap.key, e.currentTarget.closest(".fold"))
                      }
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="secondary"
              disabled={draft.gaps.length >= MAX_STEPS}
              onClick={() =>
                change({
                  gaps: [
                    ...draft.gaps,
                    step(kept?.gaps.at(-1)?.days ?? "1", true),
                  ],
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
          <button
            type="button"
            className="secondary"
            disabled={saving}
            onClick={() => change(toDraft(DEFAULT_SETTINGS))}
          >
            Reset to defaults
          </button>
          <button
            type="button"
            className="secondary"
            disabled={saving}
            onClick={() => void signOut()}
          >
            Sign out
          </button>
          <div className="savebar">
            <Reveal>{problem && <Problem message={problem} />}</Reveal>
            <p className="saved" role="status">
              {saved && (
                <>
                  <Mark right />
                  Saved
                </>
              )}
            </p>
            <button
              type="submit"
              className="primary"
              disabled={saving || !changed}
            >
              Save
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
