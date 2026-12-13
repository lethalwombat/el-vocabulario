import type { DatabaseSync } from "node:sqlite";
import { loadSettings } from "./settings.ts";
import type {
  StatusFilter,
  WordClass,
  WordItem,
  WordStatus,
  WordsPage,
} from "./types.ts";
import { articleFor, displayWord, LEVEL_SIZE } from "./words.ts";

export const PAGE_SIZE = 50;

type Row = {
  id: number;
  word: string;
  pos: string;
  word_class: WordClass;
  definition: string;
  example_es: string;
  example_en: string;
  skipped: number;
  hidden: number;
  streak: number | null;
  due_on: string | null;
  attempts: number;
  correct: number;
  last_answered: string | null;
};

/** Without case or accents. SQLite cannot do this, so search runs here. */
const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function statusOf(row: Row, learnedAfter: number): WordStatus {
  if (row.hidden) return "hidden";
  if (row.skipped) return "skipped";
  if (row.streak === null) return "new";
  return row.streak >= learnedAfter ? "learned" : "learning";
}

function toItem(row: Row, learnedAfter: number): WordItem {
  return {
    id: row.id,
    spanish: displayWord(row.word, articleFor(row.pos)),
    definition: row.definition,
    status: statusOf(row, learnedAfter),
    level: Math.ceil(row.id / LEVEL_SIZE),
    pos: row.pos,
    exampleEs: row.example_es,
    exampleEn: row.example_en,
    dueOn: row.due_on,
    streak: row.streak,
    attempts: row.attempts,
    correct: row.correct,
    lastAnswered: row.last_answered,
  };
}

/** Hides or unhides a word. Its progress and history are kept either way. */
export function setHidden(
  db: DatabaseSync,
  wordId: number,
  hidden: boolean,
): boolean {
  if (!db.prepare("SELECT 1 FROM words WHERE id = ?").get(wordId)) return false;
  db.prepare(
    hidden
      ? "INSERT OR IGNORE INTO hidden (word_id) VALUES (?)"
      : "DELETE FROM hidden WHERE word_id = ?",
  ).run(wordId);
  return true;
}

/**
 * One page of words by rank. The counts follow the level and
 * parts of speech, not the search.
 * Hidden words are left out of everything but the `hidden` filter.
 */
export function listWords(
  db: DatabaseSync,
  options: {
    today: string;
    status: StatusFilter;
    level: number | null;
    /** Any of these. Empty means all. */
    classes: readonly WordClass[];
    search: string;
    offset: number;
  },
): WordsPage {
  const { today, status, level, classes, search, offset } = options;
  const rows = db
    .prepare(`
      SELECT words.*, streak, due_on,
        coalesce(attempts, 0) AS attempts, coalesce(correct, 0) AS correct,
        last_answered, words.id IN (SELECT word_id FROM hidden) AS hidden
      FROM words
      LEFT JOIN progress ON progress.word_id = words.id
      LEFT JOIN (
        SELECT word_id, count(*) AS attempts, sum(correct) AS correct,
          max(answered_on) AS last_answered
        FROM attempts GROUP BY word_id
      ) AS history ON history.word_id = words.id
      ORDER BY words.id`)
    .all() as Row[];

  const { learnedAfter } = loadSettings(db);
  const needle = fold(search.trim());
  const counts: Record<StatusFilter, number> = {
    all: 0,
    new: 0,
    learning: 0,
    learned: 0,
    due: 0,
    skipped: 0,
    hidden: 0,
  };
  const matches: Row[] = [];
  for (const row of rows) {
    if (level !== null && Math.ceil(row.id / LEVEL_SIZE) !== level) continue;
    if (classes.length && !classes.includes(row.word_class)) continue;
    const own = statusOf(row, learnedAfter);
    const due =
      !row.hidden && !row.skipped && row.due_on !== null && row.due_on <= today;
    counts[own]++;
    if (!row.hidden) counts.all++;
    if (due) counts.due++;

    const wanted =
      status === "due" ? due : status === "all" ? !row.hidden : status === own;
    if (!wanted) continue;
    if (
      needle &&
      !fold(row.word).includes(needle) &&
      !fold(row.definition).includes(needle)
    ) {
      continue;
    }
    matches.push(row);
  }

  return {
    words: matches
      .slice(offset, offset + PAGE_SIZE)
      .map((row) => toItem(row, learnedAfter)),
    total: matches.length,
    counts,
  };
}
