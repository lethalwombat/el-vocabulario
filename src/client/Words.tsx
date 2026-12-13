import { useEffect, useRef, useState } from "react";
import type { StatusFilter, WordItem, WordsPage } from "../server/types.ts";
import { fetchWords } from "./api.ts";
import { formatDay, percent } from "./format.ts";

const LEVELS = Array.from({ length: 10 }, (_, i) => i + 1);
const STATUSES: [StatusFilter, string][] = [
  ["all", "All"],
  ["new", "New"],
  ["learning", "Learning"],
  ["learned", "Learned"],
  ["due", "Due"],
  ["skipped", "Skipped"],
];
const NAMES = Object.fromEntries(STATUSES) as Record<StatusFilter, string>;

function Word({ word }: { word: WordItem }) {
  return (
    <li>
      <details>
        <summary>
          <span className="hint">{word.id}</span>
          <span>
            <span lang="es">{word.spanish}</span>
            <span className="hint">{word.definition}</span>
          </span>
          <span className="hint">{NAMES[word.status]}</span>
        </summary>
        <div className="example">
          <p lang="es">{word.exampleEs}</p>
          <p className="hint">{word.exampleEn}</p>
        </div>
        <dl>
          <dt>Level</dt>
          <dd>{word.level}</dd>
          <dt>Part of speech</dt>
          <dd>{word.pos}</dd>
          <dt>Next review</dt>
          <dd>{formatDay(word.dueOn)}</dd>
          <dt>Correct in a row</dt>
          <dd>{word.streak ?? "–"}</dd>
          <dt>Attempts</dt>
          <dd>{word.attempts || "–"}</dd>
          <dt>Correct</dt>
          <dd>{percent(word.correct, word.attempts)}</dd>
          <dt>Last answered</dt>
          <dd>{formatDay(word.lastAnswered)}</dd>
        </dl>
      </details>
    </li>
  );
}

type Props = {
  /** Sends unsaved answers, so that the list includes them. */
  flush: () => Promise<void>;
};

export function Words({ flush }: Props) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [level, setLevel] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState<WordsPage>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  /** Changes with the filters, so that late replies are dropped. */
  const latest = useRef(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function load(offset: number) {
    const request = latest.current;
    setLoading(true);
    setFailed(false);
    try {
      await flush();
      const next = await fetchWords({ status, level, search, offset });
      if (request !== latest.current) return;
      setPage((shown) =>
        offset && shown
          ? { ...next, words: [...shown.words, ...next.words] }
          : next,
      );
    } catch {
      if (request !== latest.current) return;
      setFailed(true);
    }
    setLoading(false);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: load reads exactly these filters
  useEffect(() => {
    // A list for other filters must not stay on screen.
    setPage((shown) => shown && { ...shown, words: [], total: 0 });
    void load(0);
    return () => {
      latest.current++;
    };
  }, [status, level, search]);

  const shown = page?.words.length ?? 0;

  return (
    <div className="screen">
      <div className="heading">
        <h1 className="title">Words</h1>
        <a href="#/">Back</a>
      </div>
      <fieldset className="filters" aria-label="Status">
        {STATUSES.map(([value, name]) => (
          <button
            key={value}
            type="button"
            className="chip"
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
          >
            {name}
            <small>{page?.counts[value].toLocaleString("en") ?? "–"}</small>
          </button>
        ))}
      </fieldset>
      <select
        className="control"
        aria-label="Level"
        value={level ?? ""}
        onChange={(e) => setLevel(Number(e.target.value) || null)}
      >
        <option value="">All levels</option>
        {LEVELS.map((n) => (
          <option key={n} value={n}>
            Level {n}
          </option>
        ))}
      </select>
      <input
        type="search"
        className="control"
        aria-label="Search words"
        placeholder="Search Spanish or English"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <p className="hint" role="status">
        {loading
          ? "Loading"
          : !failed &&
            (page?.total
              ? `${shown.toLocaleString("en")} of ${page.total.toLocaleString("en")} words`
              : "No words match")}
      </p>
      <ul className="words">
        {page?.words.map((word) => (
          <Word key={word.id} word={word} />
        ))}
      </ul>
      {failed && (
        <>
          <p role="alert">Couldn’t load the words.</p>
          <button type="button" onClick={() => void load(shown)}>
            Try again
          </button>
        </>
      )}
      {!failed && page && shown < page.total && (
        <button type="button" disabled={loading} onClick={() => load(shown)}>
          Show more
        </button>
      )}
    </div>
  );
}
