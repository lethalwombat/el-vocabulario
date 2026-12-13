import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";
import { recordAnswer, recordSession, summary } from "./practice.ts";
import { createSchema } from "./schema.ts";
import { importWords } from "./words.ts";

const at = (day: string, hour = 12) => Date.parse(`${day}T${hour}:00:00Z`);

function practised(...days: string[]) {
  const db = openDatabase(":memory:");
  for (const day of days) recordSession(db, { at: at(day), today: day });
  return db;
}

describe("day streak", () => {
  it("is 0 before any session", () => {
    expect(summary(practised(), "2026-03-30")).toMatchObject({
      dayStreak: 0,
      practisedToday: false,
      lastPracticeAt: null,
    });
  });

  it("counts days back to the last gap, over a month end", () => {
    const db = practised(
      "2026-02-26",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    );
    recordSession(db, { at: at("2026-03-02", 18), today: "2026-03-02" });

    expect(summary(db, "2026-03-02")).toMatchObject({
      dayStreak: 3,
      practisedToday: true,
      lastPracticeAt: at("2026-03-02", 18),
    });
  });

  it("lasts through today, and ends after a whole day is missed", () => {
    const db = practised("2026-03-28", "2026-03-29");

    expect(summary(db, "2026-03-30")).toMatchObject({
      dayStreak: 2,
      practisedToday: false,
    });
    expect(summary(db, "2026-03-31").dayStreak).toBe(0);
  });
});

describe("time of the last practice", () => {
  it("is that of the latest answer or finished session", () => {
    const db = practised("2026-03-29");
    importWords(db, [
      {
        rank: 1,
        word: "casa",
        pos: "nf",
        definition: "house",
        example_es: "casa",
        example_en: "house",
      },
    ]);
    const today = "2026-03-30";
    recordAnswer(db, { wordId: 1, correct: true, today, at: at(today) });

    expect(summary(db, today)).toMatchObject({
      lastPracticeAt: at(today),
      // An answer alone doesn't finish a session.
      dayStreak: 1,
      practisedToday: false,
    });
  });
});

describe("POST /api/sessions", () => {
  const post = (app: ReturnType<typeof createApp>, body: unknown) =>
    app.request("/api/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  it("stores a session sent twice once", async () => {
    const db = practised();
    const app = createApp(db);
    const body = { today: "2026-03-30", at: at("2026-03-30") };

    expect((await post(app, body)).status).toBe(204);
    expect((await post(app, body)).status).toBe(204);

    expect(db.prepare("SELECT count(*) AS n FROM sessions").get()).toEqual({
      n: 1,
    });
  });

  it("rejects a missing time or date", async () => {
    const app = createApp(practised());

    expect((await post(app, { today: "2026-03-30" })).status).toBe(400);
    expect((await post(app, { at: 1 })).status).toBe(400);
  });
});

describe("a database from before answer times", () => {
  it("gains the column and keeps its attempts, however often it runs", () => {
    const db = new DatabaseSync(":memory:");
    db.exec(`
      CREATE TABLE attempts (
        id INTEGER PRIMARY KEY,
        word_id INTEGER NOT NULL,
        correct INTEGER NOT NULL,
        answered_on TEXT NOT NULL
      );
      INSERT INTO attempts (word_id, correct, answered_on)
      VALUES (1, 1, '2026-03-29')`);

    createSchema(db);
    createSchema(db);

    expect(summary(db, "2026-03-30")).toMatchObject({
      attempts: 1,
      lastPracticeAt: null,
    });
  });
});
