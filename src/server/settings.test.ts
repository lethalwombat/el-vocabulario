import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";
import { listWords } from "./list.ts";
import { buildSession, recordAnswer, summary } from "./practice.ts";
import { DEFAULT_SETTINGS, settingsError } from "./rules.ts";
import { loadSettings, saveSettings } from "./settings.ts";
import type { Settings } from "./types.ts";
import { importWords } from "./words.ts";

const today = "2026-03-30";

// Made-up sample: the real word list is not in the repository.
function loaded(settings: Partial<Settings> = {}) {
  const db = openDatabase(":memory:");
  importWords(db, [
    {
      rank: 1,
      word: "casa",
      pos: "nf",
      definition: "house",
      example_es: "casa aquí",
      example_en: "house here",
    },
  ]);
  saveSettings(db, { ...DEFAULT_SETTINGS, ...settings });
  return db;
}

const reply = (db: ReturnType<typeof loaded>, day = today) =>
  recordAnswer(db, { wordId: 1, correct: true, today: day });

const question = (db: ReturnType<typeof loaded>) =>
  buildSession(db, {
    today: "2026-12-01",
    levels: [1],
    count: 1,
    mode: "mixed",
  })[0];

describe("settings", () => {
  it("has the defaults until saved", () => {
    expect(loadSettings(openDatabase(":memory:"))).toEqual(DEFAULT_SETTINGS);
  });

  it("applies a new learned threshold to existing progress", () => {
    const db = loaded();
    reply(db);
    const status = () =>
      listWords(db, {
        today,
        status: "all",
        level: null,
        classes: [],
        search: "",
        offset: 0,
      }).words[0]?.status;
    expect([summary(db, today).learned, status()]).toEqual([0, "learning"]);

    saveSettings(db, { ...DEFAULT_SETTINGS, learnedAfter: 1 });

    expect([summary(db, today).learned, status()]).toEqual([1, "learned"]);
  });

  it.each([
    [{ typedAfter: 1, reverseAfter: 5 }, "typed", "en-es"],
    [{ typedAfter: 5, reverseAfter: 1 }, "choice", "en-es"],
    [{ typedAfter: 5, reverseAfter: 5, learnedAfter: 1 }, "choice", "es-en"],
  ] as const)("asks by %o", (settings, kind, direction) => {
    const db = loaded(settings);
    reply(db);

    expect(question(db)).toMatchObject({ kind, direction });
  });

  it("spaces reviews by the chosen gaps, repeating the last", () => {
    const db = loaded({ gaps: [2, 10] });
    const dueOn = () => db.prepare("SELECT due_on FROM progress").get()?.due_on;

    reply(db, "2026-03-01");
    expect(dueOn()).toBe("2026-03-03");
    reply(db, "2026-03-03");
    expect(dueOn()).toBe("2026-03-13");
    reply(db, "2026-03-13");
    expect(dueOn()).toBe("2026-03-23");
  });

  it("leaves scheduled dates alone when the gaps change", () => {
    const db = loaded();
    reply(db);

    saveSettings(db, { ...DEFAULT_SETTINGS, gaps: [100] });

    expect(db.prepare("SELECT due_on FROM progress").get()?.due_on).toBe(
      "2026-03-31",
    );
  });
});

describe("settingsError", () => {
  it.each([
    { learnedAfter: 0 },
    { typedAfter: 21 },
    { reverseAfter: 1.5 },
    { gaps: [] },
    { gaps: [0] },
    { gaps: [366] },
    { gaps: Array(11).fill(1) },
    { typoRetry: "yes" },
  ])("refuses %o", (change) => {
    expect(settingsError({ ...DEFAULT_SETTINGS, ...change })).not.toBeNull();
  });
});

describe("settings API", () => {
  const put = (
    app: ReturnType<typeof createApp>,
    body: unknown,
    type = "application/json",
  ) =>
    app.request("/api/settings", {
      method: "PUT",
      headers: { "content-type": type },
      body: JSON.stringify(body),
    });

  it("saves and returns every setting", async () => {
    const app = createApp(openDatabase(":memory:"));
    const next = { ...DEFAULT_SETTINGS, learnedAfter: 4, gaps: [1, 2] };

    expect((await put(app, next)).status).toBe(204);
    expect(await (await app.request("/api/settings")).json()).toEqual(next);
  });

  it("saves nothing if any value is invalid", async () => {
    const app = createApp(openDatabase(":memory:"));
    const bad = { ...DEFAULT_SETTINGS, learnedAfter: 4, gaps: [] };

    expect((await put(app, bad)).status).toBe(400);
    expect((await put(app, { learnedAfter: 4 })).status).toBe(400);
    expect((await put(app, DEFAULT_SETTINGS, "text/plain")).status).toBe(400);
    expect(await (await app.request("/api/settings")).json()).toEqual(
      DEFAULT_SETTINGS,
    );
  });
});
