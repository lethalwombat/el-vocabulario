import { useEffect, useState } from "react";
import type { Mode, Summary } from "../server/types.ts";
import { fetchSummary } from "./api.ts";
import { percent } from "./format.ts";
import { MAX_COUNT, PRESETS, type Prefs } from "./prefs.ts";

const LEVELS = Array.from({ length: 10 }, (_, i) => i + 1);
const MODES: [Mode, string][] = [
  ["mixed", "Mixed"],
  ["choice", "Choice"],
  ["typing", "Typing"],
];

function heading(summary: Summary | null | undefined): string {
  if (summary === undefined) return "Loading";
  if (summary === null) return "Can’t reach the server";
  if (summary.words === 0) return "No words yet";
  if (summary.due === 0) return "Learn new words";
  return `${summary.due} ${summary.due === 1 ? "word" : "words"} to review`;
}

type Props = {
  prefs: Prefs;
  /** Sends unsaved answers, so that the figures include them. */
  flush: () => Promise<void>;
  onChange: (prefs: Prefs) => void;
  onStart: () => void;
  starting: boolean;
  problem: string;
};

export function Home({
  prefs,
  flush,
  onChange,
  onStart,
  starting,
  problem,
}: Props) {
  const [summary, setSummary] = useState<Summary | null>();
  const [custom, setCustom] = useState(
    PRESETS.includes(prefs.count) ? "" : String(prefs.count),
  );

  useEffect(() => {
    flush()
      .then(fetchSummary)
      .then(setSummary, () => setSummary(null));
  }, [flush]);

  function toggle(level: number) {
    const levels = prefs.levels.includes(level)
      ? prefs.levels.filter((n) => n !== level)
      : [...prefs.levels, level].sort((a, b) => a - b);
    if (levels.length) onChange({ ...prefs, levels });
  }

  function typeCount(text: string) {
    const digits = text.replace(/\D/g, "").slice(0, 3);
    const count = Math.min(Number(digits), MAX_COUNT);
    setCustom(count ? String(count) : "");
    if (count) onChange({ ...prefs, count });
  }

  return (
    <div className="screen">
      <div className="heading">
        <p className="brand">El Vocabulario</p>
        <nav>
          <a href="#/words">All words</a>
          <a href="#/settings">Settings</a>
        </nav>
      </div>
      <dl className="stats">
        <div>
          <dt>Attempts</dt>
          <dd>{summary?.attempts.toLocaleString("en") ?? "–"}</dd>
        </div>
        <div>
          <dt>Correct</dt>
          <dd>{percent(summary?.correct, summary?.attempts)}</dd>
        </div>
        <div>
          <dt>Words learned</dt>
          <dd>{summary?.learned.toLocaleString("en") ?? "–"}</dd>
        </div>
      </dl>
      <div className="prompt">
        <h1 className="word">{heading(summary)}</h1>
        <p className="hint">
          {summary?.words === 0
            ? "Import the word list with pnpm import-words."
            : "New words from your levels fill any space left."}
        </p>
      </div>
      <div className="spacer" />
      <fieldset>
        <legend>Levels for new words</legend>
        <div className="levels">
          {LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              className="chip"
              aria-pressed={prefs.levels.includes(level)}
              aria-label={`Level ${level}, words ${(level - 1) * 500 + 1} to ${level * 500}`}
              onClick={() => toggle(level)}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="hint">
          {prefs.levels.length === 1
            ? "1 level, "
            : `${prefs.levels.length} levels, `}
          {prefs.levels.length * 500} words
        </p>
      </fieldset>
      <fieldset>
        <legend>Answer by</legend>
        <div className="row">
          {MODES.map(([mode, name]) => (
            <button
              key={mode}
              type="button"
              className="chip"
              aria-pressed={prefs.mode === mode}
              onClick={() => onChange({ ...prefs, mode })}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Questions</legend>
        <div className="row">
          {PRESETS.map((count) => (
            <button
              key={count}
              type="button"
              className="chip"
              aria-pressed={!custom && prefs.count === count}
              onClick={() => {
                setCustom("");
                onChange({ ...prefs, count });
              }}
            >
              {count}
            </button>
          ))}
          <input
            className="chip"
            inputMode="numeric"
            placeholder="Other"
            aria-label="Other number of questions"
            value={custom}
            onChange={(e) => typeCount(e.target.value)}
          />
        </div>
      </fieldset>
      {problem && <p role="alert">{problem}</p>}
      <button
        type="button"
        className="primary"
        disabled={starting || !summary?.words}
        onClick={onStart}
      >
        Start {prefs.count} questions
      </button>
    </div>
  );
}
