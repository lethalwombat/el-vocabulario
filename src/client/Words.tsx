import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { WORD_CLASSES } from "../server/rules.ts";
import type {
  StatusFilter,
  WordClass,
  WordItem,
  WordsPage,
} from "../server/types.ts";
import { fetchWords, setHidden } from "./api.ts";
import { formatDay, percent } from "./format.ts";
import { settled } from "./motion.ts";
import { Problem } from "./Problem.tsx";
import { Reveal } from "./Reveal.tsx";
import { PageBar } from "./TopBar.tsx";

const LEVELS = Array.from({ length: 10 }, (_, i) => i + 1);
const STATUSES: [StatusFilter, string][] = [
  ["all", "All"],
  ["new", "New"],
  ["learning", "Learning"],
  ["learned", "Learned"],
  ["due", "Due"],
  ["skipped", "Skipped"],
  ["hidden", "Hidden"],
];
const CLASS_NAMES: Record<WordClass, string> = {
  noun: "Noun",
  v: "Verb",
  adj: "Adjective",
  adv: "Adverb",
  pron: "Pronoun",
  num: "Number",
  prep: "Preposition",
  conj: "Conjunction",
  interj: "Interjection",
  art: "Article",
};
const PLACEHOLDERS = [1, 2, 3, 4, 5, 6];
const NAMES = Object.fromEntries(STATUSES) as Record<StatusFilter, string>;

type WordProps = {
  word: WordItem;
  /** The word was hidden or unhidden, so it belongs to other lists now. */
  onMoved: (id: number) => void;
};

function Word({ word, onMoved }: WordProps) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const details = useId();
  const hide = word.status !== "hidden";

  async function move() {
    setSaving(true);
    setFailed(false);
    try {
      await setHidden(word.id, hide);
      // Folds away first, unless the list has been replaced meanwhile.
      const element = row.current;
      if (element) {
        flushSync(() => setLeaving(true));
        await settled(element);
      }
      onMoved(word.id);
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  return (
    <li ref={row} className={leaving ? "fold shut" : "fold"} inert={leaving}>
      <div>
        <button
          type="button"
          className="head"
          aria-expanded={open}
          aria-controls={details}
          onClick={() => setOpen(!open)}
        >
          <span className="hint">{word.id}</span>
          <span>
            <span lang="es">{word.spanish}</span>
            <span className="hint">{word.definition}</span>
          </span>
          <span className="status">
            <span className="hint">{NAMES[word.status]}</span>
            <span className="turn" aria-hidden="true" />
          </span>
        </button>
        <div id={details} className={open ? "fold" : "fold shut"}>
          <div>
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
            <div className="actions">
              <Reveal>
                {failed && (
                  <Problem
                    message={`Couldn’t ${hide ? "hide" : "unhide"} the word.`}
                  />
                )}
              </Reveal>
              <button
                type="button"
                className="secondary"
                disabled={saving}
                aria-busy={saving}
                onClick={move}
              >
                {hide ? "Hide" : "Unhide"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

type Props = {
  /** Sends unsaved answers, so that the list includes them. */
  flush: () => Promise<unknown>;
};

/** Kept until the app is reloaded, so that coming back shows it at once. */
const kept: {
  status: StatusFilter;
  level: number | null;
  classes: WordClass[];
  search: string;
  /** With the filters it was loaded for. */
  page?: WordsPage & { filters: string };
} = { status: "all", level: null, classes: [], search: "" };

export function Words({ flush }: Props) {
  const [status, setStatus] = useState(kept.status);
  const [level, setLevel] = useState(kept.level);
  const [classes, setClasses] = useState(kept.classes);
  const [search, setSearch] = useState(kept.search);
  const [page, setPage] = useState(kept.page);
  const filters = JSON.stringify([status, level, classes, search]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  /** Words hidden or unhidden so far, to reload the counts after each. */
  const [moves, setMoves] = useState(0);
  /** Changes with the filters, so that late replies are dropped. */
  const latest = useRef(0);

  /** Fetches the words from `offset`, and on until `until` are shown. */
  async function load(offset: number, until = 0) {
    const request = latest.current;
    setLoading(true);
    setFailed(false);
    try {
      await flush();
      const query = { status, level, classes, search };
      const next = await fetchWords({ ...query, offset });
      let { words } = next;
      while (offset + words.length < Math.min(until, next.total)) {
        const more = await fetchWords({
          ...query,
          offset: offset + words.length,
        });
        if (!more.words.length) break;
        words = [...words, ...more.words];
      }
      if (request !== latest.current) return;
      setPage((old) => ({
        ...next,
        filters,
        words: offset && old ? [...old.words, ...words] : words,
      }));
    } catch {
      if (request !== latest.current) return;
      setFailed(true);
    }
    setLoading(false);
  }

  const current = page?.filters === filters ? page : undefined;
  const shown = current?.words.length ?? 0;
  // While new filters load, the previous list stays, dimmed. Not if that fails:
  // a list for other filters would then pass for this one.
  const list = failed ? current : page;
  const stale = list !== undefined && list !== current;

  // biome-ignore lint/correctness/useExhaustiveDependencies: load reads exactly these filters
  useEffect(() => {
    Object.assign(kept, { status, level, classes, search });
    void load(0, shown);
    return () => {
      latest.current++;
    };
  }, [status, level, classes, search, moves]);

  useEffect(() => {
    kept.page = page;
  }, [page]);

  function toggle(name: WordClass) {
    setClasses((old) =>
      old.includes(name) ? old.filter((n) => n !== name) : [...old, name],
    );
  }

  function remove(id: number) {
    // At once, so that a failed reload doesn't leave the word behind.
    setPage((old) => {
      if (!old?.words.some((word) => word.id === id)) return old;
      const words = old.words.filter((word) => word.id !== id);
      return { ...old, words, total: old.total - 1 };
    });
    setMoves((n) => n + 1);
  }

  return (
    <div className="screen">
      <PageBar title="Words" />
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
      <div className="select">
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
        <span className="turn" aria-hidden="true" />
      </div>
      <fieldset className="classes" aria-label="Part of speech">
        {WORD_CLASSES.map((name) => (
          <button
            key={name}
            type="button"
            className="chip"
            aria-pressed={classes.includes(name)}
            onClick={() => toggle(name)}
          >
            {CLASS_NAMES[name]}
          </button>
        ))}
      </fieldset>
      <input
        type="search"
        className="control"
        aria-label="Search words"
        placeholder="Search Spanish or English"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <p className="hint tally" role="status">
        {list
          ? list.total
            ? `${list.words.length.toLocaleString("en")} of ${list.total.toLocaleString("en")} words`
            : "No words match"
          : "\u00a0"}
      </p>
      {/* A new list for each filter, which closes its rows and fades it in. */}
      <ul
        key={list ? list.filters : "loading"}
        className="words"
        data-stale={stale || undefined}
        aria-busy={loading}
      >
        {list?.words.map((word) => (
          <Word key={word.id} word={word} onMoved={remove} />
        ))}
        {!list &&
          !failed &&
          PLACEHOLDERS.map((n) => (
            <li key={n} className="row-ph" aria-hidden="true">
              <span className="ph" />
            </li>
          ))}
      </ul>
      <Reveal>
        {failed && (
          <Problem
            message="Couldn’t load the words."
            onRetry={() => void load(shown)}
          />
        )}
      </Reveal>
      {!failed && list && list.words.length < list.total && (
        <button
          type="button"
          className="secondary"
          disabled={loading}
          onClick={() => load(shown)}
        >
          Show more
        </button>
      )}
    </div>
  );
}
