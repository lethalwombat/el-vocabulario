import type { DatabaseSync } from "node:sqlite";
import { loadSettings } from "./settings.ts";
import type { Answer, Mode, Question, Settings, Summary } from "./types.ts";
import { articleFor, displayWord, LEVEL_SIZE, LEVELS } from "./words.ts";

const CHOICES = 4;
/** Wrong options are drawn from this many words of a similar rank. */
const NEARBY = 30;
/** A condition on a `words.id` or `word_id` column. */
const NOT_HIDDEN = "NOT IN (SELECT word_id FROM hidden)";

type Row = {
  id: number;
  word: string;
  pos: string;
  word_class: string;
  definition: string;
  example_es: string;
  example_en: string;
  streak: number;
};

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Days in a row with a finished session, up to today. Today not being done yet
 * doesn't break it.
 */
function dayStreak(db: DatabaseSync, today: string) {
  const days = db
    .prepare(`
      SELECT DISTINCT finished_on AS day FROM sessions
      WHERE finished_on <= ? ORDER BY finished_on DESC`)
    .all(today)
    .map((row) => row.day as string);
  const practisedToday = days[0] === today;
  let expected = practisedToday ? today : addDays(today, -1);
  let length = 0;
  while (days[length] === expected) {
    length++;
    expected = addDays(expected, -1);
  }
  return { dayStreak: length, practisedToday };
}

export function recordSession(
  db: DatabaseSync,
  session: { at: number; today: string },
): void {
  db.prepare(
    "INSERT OR IGNORE INTO sessions (finished_at, finished_on) VALUES (?, ?)",
  ).run(session.at, session.today);
}

function levelWords(db: DatabaseSync): number[] {
  // LEVEL_SIZE is written into the query: a bound number would not divide whole.
  const rows = db
    .prepare(`
      SELECT (id - 1) / ${LEVEL_SIZE} + 1 AS level, count(*) AS words
      FROM words WHERE skipped = 0 AND id ${NOT_HIDDEN} GROUP BY level`)
    .all() as { level: number; words: number }[];
  const counts = new Map(rows.map((row) => [row.level, row.words]));
  return Array.from({ length: LEVELS }, (_, i) => counts.get(i + 1) ?? 0);
}

export function summary(db: DatabaseSync, today: string): Summary {
  const totals = db
    .prepare(`
      SELECT
        (SELECT count(*) FROM progress JOIN words ON words.id = word_id
          WHERE due_on <= ? AND skipped = 0 AND words.id ${NOT_HIDDEN}) AS due,
        (SELECT count(*) FROM words
          WHERE skipped = 0 AND id ${NOT_HIDDEN}) AS words,
        (SELECT count(*) FROM attempts
          WHERE word_id ${NOT_HIDDEN}) AS attempts,
        (SELECT count(*) FROM attempts
          WHERE correct = 1 AND word_id ${NOT_HIDDEN}) AS correct,
        (SELECT count(*) FROM progress JOIN words ON words.id = word_id
          WHERE streak >= ? AND skipped = 0 AND words.id ${NOT_HIDDEN})
          AS learned,
        (SELECT max(at) FROM (
          SELECT answered_at AS at FROM attempts
          UNION ALL SELECT finished_at FROM sessions)) AS lastPracticeAt`)
    .get(today, loadSettings(db).learnedAfter) as Omit<
    Summary,
    "dayStreak" | "practisedToday" | "levelWords"
  >;
  return { ...totals, levelWords: levelWords(db), ...dayStreak(db, today) };
}

/** Due reviews first, then new words from the chosen levels by frequency. */
function pickWords(
  db: DatabaseSync,
  today: string,
  levels: number[],
  count: number,
): Row[] {
  const due = db
    .prepare(`
      SELECT words.*, streak FROM progress JOIN words ON words.id = word_id
      WHERE due_on <= ? AND skipped = 0 AND words.id ${NOT_HIDDEN}
      ORDER BY due_on, words.id LIMIT ?`)
    .all(today, count) as Row[];
  const room = count - due.length;
  if (room === 0 || levels.length === 0) return due;

  // Ranges, not division: node:sqlite binds numbers as floating point.
  const inLevels = levels.map(() => "id BETWEEN ? AND ?").join(" OR ");
  const fresh = db
    .prepare(`
      SELECT words.*, 0 AS streak FROM words
      WHERE skipped = 0 AND id ${NOT_HIDDEN} AND (${inLevels})
        AND id NOT IN (SELECT word_id FROM progress)
      ORDER BY id LIMIT ?`)
    .all(
      ...levels.flatMap((level) => [
        (level - 1) * LEVEL_SIZE + 1,
        level * LEVEL_SIZE,
      ]),
      room,
    ) as Row[];
  return [...due, ...fresh];
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

const answerOf = (row: Pick<Row, "word" | "pos">): Answer => ({
  word: row.word,
  article: articleFor(row.pos),
});

/** Words of the same class that share a meaning, so are also right. */
function synonymsOf(db: DatabaseSync, row: Row): Answer[] {
  const rows = db
    .prepare(`
      SELECT DISTINCT words.word, words.pos FROM meanings AS mine
      JOIN meanings AS theirs ON theirs.meaning = mine.meaning
      JOIN words ON words.id = theirs.word_id
      WHERE mine.word_id = ? AND words.id <> ? AND words.word_class = ?`)
    .all(row.id, row.id, row.word_class) as Pick<Row, "word" | "pos">[];
  return rows.map(answerOf);
}

function wrongOptions(
  db: DatabaseSync,
  row: Row,
  text: (other: Row) => string,
  random: () => number,
): string[] {
  const query = (sameClass: boolean) =>
    db
      .prepare(`
        SELECT words.*, 0 AS streak FROM words
        WHERE skipped = 0 AND id <> ? AND id ${NOT_HIDDEN}
          ${sameClass ? "AND word_class = ?" : "AND word_class <> ?"}
          AND id NOT IN (
            SELECT theirs.word_id FROM meanings AS mine
            JOIN meanings AS theirs ON theirs.meaning = mine.meaning
            WHERE mine.word_id = ?)
        ORDER BY abs(id - ?) LIMIT ?`)
      .all(row.id, row.word_class, row.id, row.id, NEARBY) as Row[];

  const picked = new Set<string>();
  // Other classes only fill the gap left by classes with very few words.
  for (const sameClass of [true, false]) {
    for (const other of shuffle(query(sameClass), random)) {
      if (picked.size === CHOICES - 1) break;
      if (text(other) !== text(row)) picked.add(text(other));
    }
  }
  return [...picked];
}

function toQuestion(
  db: DatabaseSync,
  row: Row,
  mode: Mode,
  settings: Settings,
  random: () => number,
): Question {
  const typed =
    mode === "typing" ||
    (mode === "mixed" && row.streak >= settings.typedAfter);
  // Typing is always into Spanish; choice turns round once a word is known.
  const direction =
    typed || row.streak >= settings.reverseAfter ? "en-es" : "es-en";
  const spanish = (r: Row) => displayWord(r.word, articleFor(r.pos));
  const answerText = (r: Row) =>
    direction === "es-en" ? r.definition : spanish(r);

  return {
    id: row.id,
    kind: typed ? "typed" : "choice",
    direction,
    prompt: direction === "es-en" ? spanish(row) : row.definition,
    answer: answerText(row),
    exampleEs: row.example_es,
    exampleEn: row.example_en,
    options: typed
      ? []
      : shuffle(
          [answerText(row), ...wrongOptions(db, row, answerText, random)],
          random,
        ),
    expected: answerOf(row),
    synonyms: typed ? synonymsOf(db, row) : [],
    streak: row.streak,
  };
}

export function buildSession(
  db: DatabaseSync,
  options: { today: string; levels: number[]; count: number; mode: Mode },
  random: () => number = Math.random,
): Question[] {
  const { today, levels, count, mode } = options;
  const rows = pickWords(db, today, levels, count);
  const settings = loadSettings(db);
  return shuffle(rows, random).map((row) =>
    toQuestion(db, row, mode, settings, random),
  );
}

/**
 * Records the first answer to a word. An answer to a word that is not due is a
 * repeat of one already recorded, and changes nothing.
 */
export function recordAnswer(
  db: DatabaseSync,
  answer: { wordId: number; correct: boolean; today: string; at?: number },
): boolean {
  const { wordId, correct, today, at } = answer;
  if (!db.prepare("SELECT 1 FROM words WHERE id = ?").get(wordId)) return false;

  const previous = db
    .prepare("SELECT streak, due_on FROM progress WHERE word_id = ?")
    .get(wordId) as { streak: number; due_on: string } | undefined;
  if (previous && previous.due_on > today) return true;

  const streak = correct ? (previous?.streak ?? 0) + 1 : 0;
  const { gaps } = loadSettings(db);
  // The first gap follows a miss too, and the last one repeats.
  const gap = gaps[Math.min(Math.max(streak, 1), gaps.length) - 1] as number;
  // Together, so that a result sent again after a failure counts once.
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`
      INSERT INTO attempts (word_id, correct, answered_on, answered_at)
      VALUES (?, ?, ?, ?)`).run(wordId, correct ? 1 : 0, today, at ?? null);
    db.prepare(`
      INSERT INTO progress (word_id, streak, due_on) VALUES (?, ?, ?)
      ON CONFLICT (word_id) DO UPDATE SET
        streak = excluded.streak, due_on = excluded.due_on`).run(
      wordId,
      streak,
      addDays(today, gap),
    );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return true;
}
