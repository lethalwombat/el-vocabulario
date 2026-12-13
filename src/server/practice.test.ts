import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";
import { setHidden } from "./list.ts";
import { buildSession, recordAnswer, summary } from "./practice.ts";
import { importWords, meaningsOf } from "./words.ts";

const entry = (
  rank: number,
  word: string,
  pos: string,
  definition: string,
) => ({
  rank,
  word,
  pos,
  definition,
  example_es: `${word} aquí`,
  example_en: `${definition} here`,
});

// Made-up sample: the real word list is not in the repository.
const sample = [
  entry(1, "se", "pron", "[“reflexive” marker]"),
  entry(2, "casa", "nf", "house, home"),
  entry(3, "hogar", "nm", "home"),
  entry(4, "árbol", "nm", "tree"),
  entry(5, "perro", "nm", "dog"),
  entry(6, "gato", "nm", "cat"),
  entry(7, "joven", "nc", "young person"),
  entry(501, "libro", "nm", "book"),
];

function loaded() {
  const db = openDatabase(":memory:");
  importWords(db, sample);
  return db;
}

const today = "2026-03-30";
const session = (
  db: ReturnType<typeof loaded>,
  overrides: Partial<Parameters<typeof buildSession>[1]> = {},
) =>
  buildSession(db, {
    today,
    levels: [1],
    count: 10,
    mode: "mixed",
    ...overrides,
  });
const ids = (questions: { id: number }[]) =>
  questions.map((q) => q.id).sort((a, b) => a - b);

describe("importWords", () => {
  it("skips words that are only a grammar note", () => {
    expect(meaningsOf("[“reflexive” marker]")).toEqual([]);
    expect(summary(loaded(), today)).toMatchObject({ due: 0, words: 7 });
  });

  it("can run again without losing progress", () => {
    const db = loaded();
    recordAnswer(db, { wordId: 2, correct: true, today });

    importWords(db, sample);

    expect(summary(db, "2026-04-01")).toMatchObject({ due: 1, words: 7 });
  });

  it("rejects a file of the wrong shape", () => {
    expect(() => importWords(openDatabase(":memory:"), [{}])).toThrow();
  });
});

describe("buildSession", () => {
  it("says how many times in a row each word was right", () => {
    const db = loaded();
    recordAnswer(db, { wordId: 2, correct: true, today: "2026-03-01" });

    const questions = session(db);

    expect(questions.find((q) => q.id === 2)?.streak).toBe(1);
    expect(questions.find((q) => q.id !== 2)?.streak).toBe(0);
  });

  it("offers new words from the chosen levels, most frequent first", () => {
    const db = loaded();

    expect(ids(session(db, { count: 3 }))).toEqual([2, 3, 4]);
    expect(ids(session(db, { levels: [2] }))).toEqual([501]);
  });

  it("puts due reviews before new words, whatever their level", () => {
    const db = loaded();
    recordAnswer(db, { wordId: 501, correct: true, today: "2026-03-01" });

    expect(ids(session(db, { count: 2 }))).toEqual([2, 501]);
  });

  it("shows new words in Spanish with their article and four options", () => {
    const question = session(loaded()).find((q) => q.id === 4);

    expect(question).toMatchObject({
      kind: "choice",
      direction: "es-en",
      prompt: "el árbol",
      answer: "tree",
    });
    expect(new Set(question?.options).size).toBe(4);
    expect(question?.options).toContain("tree");
  });

  it("never offers a synonym as a wrong option", () => {
    const question = session(loaded()).find((q) => q.id === 2);

    expect(question?.options).not.toContain("home");
  });

  it("types a word after two correct answers in a row", () => {
    const db = loaded();
    recordAnswer(db, { wordId: 2, correct: true, today: "2026-03-01" });
    recordAnswer(db, { wordId: 2, correct: true, today: "2026-03-02" });

    const question = session(db).find((q) => q.id === 2);

    expect(question).toMatchObject({
      kind: "typed",
      direction: "en-es",
      prompt: "house, home",
      answer: "la casa",
      synonyms: [{ word: "hogar", article: "el" }],
    });
  });

  it("follows the chosen mode over word strength", () => {
    const typing = session(loaded(), { mode: "typing" });

    expect(typing.every((q) => q.kind === "typed")).toBe(true);
    expect(typing.find((q) => q.id === 7)?.expected.article).toBeNull();
  });
});

describe("recordAnswer", () => {
  const dueOn = (db: ReturnType<typeof loaded>) =>
    db.prepare("SELECT streak, due_on FROM progress WHERE word_id = 2").get();

  it("widens the gap with each correct answer and resets on a miss", () => {
    const db = loaded();
    const answer = (correct: boolean, day: string) =>
      recordAnswer(db, { wordId: 2, correct, today: day });

    answer(true, "2026-03-01");
    expect(dueOn(db)).toMatchObject({ streak: 1, due_on: "2026-03-02" });
    answer(true, "2026-03-02");
    expect(dueOn(db)).toMatchObject({ streak: 2, due_on: "2026-03-05" });
    answer(false, "2026-03-05");
    expect(dueOn(db)).toMatchObject({ streak: 0, due_on: "2026-03-06" });
  });

  it("ignores a repeat of an answer already recorded", () => {
    const db = loaded();
    recordAnswer(db, { wordId: 2, correct: true, today });
    recordAnswer(db, { wordId: 2, correct: true, today });

    expect(dueOn(db)).toMatchObject({ streak: 1 });
  });
});

describe("practice API", () => {
  const post = (body: unknown, type = "application/json") =>
    createApp(loaded()).request("/api/answers", {
      method: "POST",
      headers: { "content-type": type },
      body: JSON.stringify(body),
    });

  it("serves a session and records an answer", async () => {
    const app = createApp(loaded());

    const res = await app.request(
      `/api/session?today=${today}&levels=1&count=2&mode=mixed`,
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(2);
    expect((await post({ wordId: 2, correct: true, today })).status).toBe(204);
  });

  it.each([
    "/api/summary?today=tomorrow",
    `/api/session?today=${today}&levels=11&count=5&mode=mixed`,
    `/api/session?today=${today}&levels=1&count=0&mode=mixed`,
    `/api/session?today=${today}&levels=1&count=5&mode=other`,
  ])("rejects %s", async (url) => {
    expect((await createApp(loaded()).request(url)).status).toBe(400);
  });

  it("rejects bad answers", async () => {
    expect((await post({ wordId: 2, today })).status).toBe(400);
    expect((await post({}, "text/plain")).status).toBe(400);
    expect((await post({ wordId: 999, correct: true, today })).status).toBe(
      404,
    );
  });
});

describe("summary figures", () => {
  const figures = (db: ReturnType<typeof loaded>, day = today) => {
    const { attempts, correct, learned } = summary(db, day);
    return { attempts, correct, learned };
  };
  const reply = (
    db: ReturnType<typeof loaded>,
    correct: boolean,
    day: string,
    wordId = 2,
  ) => recordAnswer(db, { wordId, correct, today: day });

  it("starts at zero", () => {
    expect(figures(loaded())).toEqual({ attempts: 0, correct: 0, learned: 0 });
  });

  it("counts each attempt, and a result sent twice once", () => {
    const db = loaded();

    reply(db, true, today);
    reply(db, true, today);
    reply(db, false, today, 3);

    expect(figures(db)).toEqual({ attempts: 2, correct: 1, learned: 0 });
  });

  it("learns a word after two in a row, until it is missed", () => {
    const db = loaded();

    reply(db, true, "2026-03-30");
    reply(db, true, "2026-03-31");
    expect(figures(db)).toEqual({ attempts: 2, correct: 2, learned: 1 });

    reply(db, false, "2026-04-03");
    expect(figures(db)).toEqual({ attempts: 3, correct: 2, learned: 0 });
  });
});

describe("hidden words", () => {
  it("are not asked, whether due or new", () => {
    const db = loaded();
    recordAnswer(db, { wordId: 2, correct: true, today: "2026-03-01" });
    setHidden(db, 2, true);
    setHidden(db, 4, true);

    expect(ids(session(db))).toEqual([3, 5, 6, 7]);
  });

  it("are left out of every figure until unhidden", () => {
    const db = loaded();
    recordAnswer(db, { wordId: 2, correct: true, today: "2026-03-01" });
    recordAnswer(db, { wordId: 2, correct: true, today: "2026-03-02" });
    const before = summary(db, today);

    setHidden(db, 2, true);
    expect(summary(db, today)).toEqual({
      due: 0,
      words: 6,
      levelWords: [5, 1, ...Array(8).fill(0)],
      attempts: 0,
      correct: 0,
      learned: 0,
      dayStreak: 0,
      practisedToday: false,
      lastPracticeAt: null,
    });

    setHidden(db, 2, false);
    expect(summary(db, today)).toEqual(before);
  });

  it("are left out of their level count, as skipped words are", () => {
    const db = loaded();
    const empty = Array(8).fill(0);
    expect(summary(db, today).levelWords).toEqual([6, 1, ...empty]);
    setHidden(db, 3, true);
    expect(summary(db, today).levelWords).toEqual([5, 1, ...empty]);
  });

  it("count a late answer only once unhidden", () => {
    const db = loaded();
    setHidden(db, 2, true);

    expect(recordAnswer(db, { wordId: 2, correct: true, today })).toBe(true);
    expect(summary(db, today).attempts).toBe(0);

    setHidden(db, 2, false);
    expect(summary(db, today).attempts).toBe(1);
  });

  it("are never a wrong option", () => {
    const db = loaded();
    setHidden(db, 5, true);

    const options = session(db, { mode: "choice" }).flatMap((q) => q.options);

    expect(options).not.toContain("dog");
  });

  it("are still accepted as a synonym", () => {
    const db = loaded();
    setHidden(db, 3, true);

    const casa = session(db, { mode: "typing" }).find((q) => q.id === 2);

    expect(casa?.synonyms).toEqual([{ word: "hogar", article: "el" }]);
  });
});
