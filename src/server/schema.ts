import type { DatabaseSync } from "node:sqlite";

// Runs on every start, including against a restored production database, so
// every statement must be safe to repeat and must never drop data.
export function createSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS words (
      id INTEGER PRIMARY KEY, -- frequency rank
      word TEXT NOT NULL,
      pos TEXT NOT NULL,
      word_class TEXT NOT NULL,
      definition TEXT NOT NULL,
      example_es TEXT NOT NULL,
      example_en TEXT NOT NULL,
      skipped INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS meanings (
      word_id INTEGER NOT NULL REFERENCES words (id),
      meaning TEXT NOT NULL,
      PRIMARY KEY (word_id, meaning)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS meanings_by_meaning ON meanings (meaning);
    CREATE TABLE IF NOT EXISTS progress (
      word_id INTEGER PRIMARY KEY REFERENCES words (id),
      streak INTEGER NOT NULL,
      due_on TEXT NOT NULL -- YYYY-MM-DD in the learner's time zone
    );
    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY,
      word_id INTEGER NOT NULL REFERENCES words (id),
      correct INTEGER NOT NULL,
      answered_on TEXT NOT NULL -- YYYY-MM-DD, as progress.due_on
    );
    CREATE TABLE IF NOT EXISTS sessions (
      finished_at INTEGER PRIMARY KEY, -- milliseconds since 1970
      finished_on TEXT NOT NULL -- YYYY-MM-DD, as progress.due_on
    );
    CREATE TABLE IF NOT EXISTS hidden (
      word_id INTEGER PRIMARY KEY REFERENCES words (id)
    );
    CREATE TABLE IF NOT EXISTS settings (
      name TEXT PRIMARY KEY,
      value TEXT NOT NULL -- JSON; a missing row means the default
    ) WITHOUT ROWID;
  `);
  // Milliseconds since 1970, and NULL for answers from before it was kept.
  addColumn(db, "attempts", "answered_at", "INTEGER");
}

function addColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  type: string,
): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (columns.some(({ name }) => name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
}
