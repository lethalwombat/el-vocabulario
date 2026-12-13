import { useCallback, useEffect, useState } from "react";
import type { Mode, Summary } from "../server/types.ts";
import { fetchSummary } from "./api.ts";
import { Elapsed } from "./Elapsed.tsx";
import { Figure } from "./Figure.tsx";
import { Problem } from "./Problem.tsx";
import { MAX_COUNT, PRESETS, type Prefs } from "./prefs.ts";
import { Reveal } from "./Reveal.tsx";
import { TopBar } from "./TopBar.tsx";

const LEVELS = Array.from({ length: 10 }, (_, i) => i + 1);
const MODES: [Mode, string][] = [
  ["mixed", "Mixed"],
  ["choice", "Choice"],
  ["typing", "Typing"],
];

function heading(summary: Summary): string {
  if (summary.words === 0) return "No words yet";
  if (summary.due === 0) return "Learn new words";
  return `${summary.due} ${summary.due === 1 ? "word" : "words"} to review`;
}

function hintFor(summary: Summary): string {
  if (summary.words === 0)
    return "Import the word list with pnpm import-words.";
  return summary.due === 0
    ? "Nothing is due today."
    : "New words from your levels fill any space left.";
}

/** The last figures, shown at once on return while new ones load. */
let lastSummary: Summary | undefined;

type Props = {
  prefs: Prefs;
  /** Sends unsaved answers, so that the figures include them. */
  flush: () => Promise<unknown>;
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
  const [summary, setSummary] = useState(lastSummary);
  const [failed, setFailed] = useState(false);
  const [custom, setCustom] = useState(
    PRESETS.includes(prefs.count) ? "" : String(prefs.count),
  );

  const load = useCallback(() => {
    setFailed(false);
    flush()
      .then(fetchSummary)
      .then(
        (next) => {
          lastSummary = next;
          setSummary(next);
        },
        () => setFailed(true),
      );
  }, [flush]);

  useEffect(load, [load]);
  // A page left open overnight would otherwise still say today is done.
  useEffect(() => {
    const reload = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [load]);

  // What stands in for a figure or a line that has not arrived.
  const waiting = !summary && !failed;
  const figure = (value: number | undefined, unit?: string) =>
    value !== undefined ? (
      <Figure value={value} unit={unit} />
    ) : waiting ? (
      <span className="ph" />
    ) : (
      "–"
    );
  // Rounded down, so that 100% means no misses.
  const share = summary?.attempts
    ? Math.floor((summary.correct * 100) / summary.attempts)
    : undefined;

  const chosenWords =
    summary &&
    prefs.levels.reduce(
      (sum, level) => sum + (summary.levelWords[level - 1] ?? 0),
      0,
    );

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
      <TopBar>
        <p className="brand">El Vocabulario</p>
        <nav>
          <a href="#/words">All words</a>
          <a href="#/settings">Settings</a>
        </nav>
      </TopBar>
      <dl className="stats">
        <div>
          <dt>Attempts</dt>
          <dd>{figure(summary?.attempts)}</dd>
        </div>
        <div>
          <dt>Correct</dt>
          <dd>{figure(share, "%")}</dd>
        </div>
        <div>
          <dt>Words learned</dt>
          <dd>{figure(summary?.learned)}</dd>
        </div>
        <div className="half">
          <dt>Day streak</dt>
          <dd>
            {figure(summary?.dayStreak)}
            {summary && summary.dayStreak > 0 && !summary.practisedToday && (
              <small>Not done today</small>
            )}
          </dd>
        </div>
        <div className="half">
          <dt>Since last practice</dt>
          <dd className="clock">
            {summary?.lastPracticeAt ? (
              <Elapsed since={summary.lastPracticeAt} />
            ) : waiting ? (
              <span className="ph" />
            ) : (
              "–"
            )}
          </dd>
        </div>
      </dl>
      {/* Replaced when the figures arrive, which fades the text in. */}
      <div className="prompt" key={summary ? "loaded" : "waiting"}>
        <h1 className="word headline" aria-busy={waiting}>
          {summary ? heading(summary) : waiting && <span className="ph" />}
        </h1>
        <p className="hint">{summary ? hintFor(summary) : "\u00a0"}</p>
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
            ? "1 level"
            : `${prefs.levels.length} levels`}
          {chosenWords !== undefined &&
            `, ${chosenWords.toLocaleString("en")} ${chosenWords === 1 ? "word" : "words"}`}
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
      <Reveal>
        {failed && <Problem message="Can’t reach the server." onRetry={load} />}
      </Reveal>
      <Reveal>{problem && <Problem message={problem} />}</Reveal>
      <button
        type="button"
        className="primary"
        disabled={starting || !summary?.words}
        aria-busy={starting}
        onClick={onStart}
      >
        {starting && <span className="spinner" aria-hidden="true" />}
        Start {prefs.count} questions
      </button>
    </div>
  );
}
