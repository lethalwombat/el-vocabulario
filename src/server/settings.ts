import type { DatabaseSync } from "node:sqlite";
import { DEFAULT_SETTINGS, isValid, SETTING_KEYS } from "./rules.ts";
import type { Settings } from "./types.ts";

/** The saved settings, with the default for any that has none. */
export function loadSettings(db: DatabaseSync): Settings {
  const rows = db.prepare("SELECT name, value FROM settings").all() as {
    name: string;
    value: string;
  }[];
  const stored = new Map(rows.map((row) => [row.name, row.value]));
  const entries = SETTING_KEYS.map((key) => {
    const text = stored.get(key);
    const value: unknown = text === undefined ? undefined : JSON.parse(text);
    return [key, isValid(key, value) ? value : DEFAULT_SETTINGS[key]];
  });
  return Object.fromEntries(entries) as Settings;
}

/** Stores every setting. They must have passed `settingsError`. */
export function saveSettings(db: DatabaseSync, settings: Settings): void {
  const upsert = db.prepare(`
    INSERT INTO settings (name, value) VALUES (?, ?)
    ON CONFLICT (name) DO UPDATE SET value = excluded.value`);
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const key of SETTING_KEYS) {
      upsert.run(key, JSON.stringify(settings[key]));
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
