import type { DatabaseSync } from "node:sqlite";
import type { Article } from "./types.ts";

export type Entry = {
  rank: number;
  word: string;
  pos: string;
  definition: string;
  example_es: string;
  example_en: string;
};

export const LEVEL_SIZE = 500;
export const LEVELS = 10;

/** `nc` and `nmf` nouns have no single article, so they get none. */
export function articleFor(pos: string): Article {
  if (pos === "nm" || pos === "nf (el)") return "el";
  if (pos === "nf") return "la";
  if (pos === "nm/f") return "either";
  return null;
}

export function displayWord(word: string, article: Article): string {
  if (article === null) return word;
  return `${article === "either" ? "el/la" : article} ${word}`;
}

/** Broad word class, so that synonyms and wrong options match the answer. */
function wordClass(pos: string): string {
  return pos.startsWith("n") && pos !== "num" ? "noun" : pos;
}

/**
 * The separate meanings in a definition, with grammar notes in brackets
 * removed. A definition that is only a note has none.
 */
export function meaningsOf(definition: string): string[] {
  const bare = definition.replace(/\([^)]*\)|\[[^\]]*\]/g, "");
  const parts = bare.split(/[,;]/).map((part) => part.trim().toLowerCase());
  return [...new Set(parts.filter(Boolean))];
}

function isEntry(value: unknown): value is Entry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    Number.isInteger(entry.rank) &&
    ["word", "pos", "definition", "example_es", "example_en"].every(
      (key) => typeof entry[key] === "string",
    )
  );
}

/**
 * Adds or updates words by rank. Learning progress is left alone.
 * Returns how many words can be practised.
 */
export function importWords(db: DatabaseSync, entries: unknown): number {
  if (!Array.isArray(entries) || !entries.every(isEntry)) {
    throw new Error("Expected an array of dictionary entries");
  }
  const upsert = db.prepare(`
    INSERT INTO words
      (id, word, pos, word_class, definition, example_es, example_en, skipped)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET
      word = excluded.word, pos = excluded.pos,
      word_class = excluded.word_class, definition = excluded.definition,
      example_es = excluded.example_es, example_en = excluded.example_en,
      skipped = excluded.skipped`);
  const clear = db.prepare("DELETE FROM meanings WHERE word_id = ?");
  const add = db.prepare(
    "INSERT INTO meanings (word_id, meaning) VALUES (?, ?)",
  );

  let usable = 0;
  db.exec("BEGIN");
  try {
    for (const entry of entries) {
      const meanings = meaningsOf(entry.definition);
      if (meanings.length > 0) usable++;
      upsert.run(
        entry.rank,
        entry.word,
        entry.pos,
        wordClass(entry.pos),
        entry.definition,
        entry.example_es,
        entry.example_en,
        meanings.length > 0 ? 0 : 1,
      );
      clear.run(entry.rank);
      for (const meaning of meanings) add.run(entry.rank, meaning);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return usable;
}
