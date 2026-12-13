import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";
import { listWords, PAGE_SIZE, setHidden } from "./list.ts";
import { recordAnswer } from "./practice.ts";
import { importWords } from "./words.ts";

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

const today = "2026-03-30";

// Made-up sample: the real word list is not in the repository.
function loaded() {
  const db = openDatabase(":memory:");
  importWords(db, [
    entry(1, "se", "pron", "[“reflexive” marker]"),
    entry(2, "casa", "nf", "house, home"),
    entry(3, "año", "nm", "year"),
    entry(4, "árbol", "nm", "tree"),
    entry(501, "libro", "nm", "book"),
  ]);
  const reply = (wordId: number, correct: boolean, day: string) =>
    recordAnswer(db, { wordId, correct, today: day });
  // casa: learned, not due. año: learning, due. árbol and libro: new.
  reply(2, true, "2026-03-28");
  reply(2, true, "2026-03-29");
  reply(3, false, "2026-03-29");
  return db;
}

const list = (overrides: Partial<Parameters<typeof listWords>[1]> = {}) =>
  listWords(loaded(), {
    today,
    status: "all",
    level: null,
    classes: [],
    search: "",
    offset: 0,
    ...overrides,
  });
const ids = (page: { words: { id: number }[] }) => page.words.map((w) => w.id);

describe("listWords", () => {
  it("lists every word by rank with a count for each status", () => {
    const page = list();

    expect(ids(page)).toEqual([1, 2, 3, 4, 501]);
    expect(page.total).toBe(5);
    expect(page.counts).toEqual({
      all: 5,
      new: 2,
      learning: 1,
      learned: 1,
      due: 1,
      skipped: 1,
      hidden: 0,
    });
  });

  it("shows a word's schedule and answer history", () => {
    expect(list().words[1]).toMatchObject({
      spanish: "la casa",
      status: "learned",
      level: 1,
      dueOn: "2026-04-01",
      streak: 2,
      attempts: 2,
      correct: 2,
      lastAnswered: "2026-03-29",
    });
  });

  it("leaves schedule and history empty for a new word", () => {
    expect(list({ search: "libro" }).words[0]).toMatchObject({
      status: "new",
      level: 2,
      dueOn: null,
      streak: null,
      attempts: 0,
      lastAnswered: null,
    });
  });

  it.each([
    ["new", [4, 501]],
    ["learning", [3]],
    ["learned", [2]],
    ["due", [3]],
    ["skipped", [1]],
  ] as const)("filters by %s", (status, expected) => {
    expect(ids(list({ status }))).toEqual(expected);
  });

  it("filters by any of several parts of speech", () => {
    expect(ids(list({ classes: ["pron"] }))).toEqual([1]);
    expect(ids(list({ classes: ["noun"] }))).toEqual([2, 3, 4, 501]);
    expect(ids(list({ classes: ["pron", "noun"] }))).toEqual([1, 2, 3, 4, 501]);
    expect(ids(list({ classes: ["v"] }))).toEqual([]);
  });

  it("combines parts of speech with status and counts within them", () => {
    const page = list({ classes: ["noun"], status: "new" });

    expect(ids(page)).toEqual([4, 501]);
    expect(page.counts).toMatchObject({ all: 4, new: 2, skipped: 0 });
  });

  it("searches both languages, ignoring case and accents", () => {
    expect(ids(list({ search: "ANO" }))).toEqual([3]);
    expect(ids(list({ search: "arbol" }))).toEqual([4]);
    expect(ids(list({ search: "Home" }))).toEqual([2]);
  });

  it("counts within the level, whatever the search", () => {
    const page = list({ level: 2, search: "nothing" });

    expect(page.total).toBe(0);
    expect(page.counts).toMatchObject({ all: 1, new: 1 });
  });

  it("returns one page at a time", () => {
    const db = openDatabase(":memory:");
    importWords(
      db,
      Array.from({ length: PAGE_SIZE + 2 }, (_, i) =>
        entry(i + 1, `palabra${i}`, "nf", "word"),
      ),
    );
    const options = {
      today,
      status: "all",
      level: null,
      classes: [],
      search: "",
    } as const;

    expect(listWords(db, { ...options, offset: 0 }).words).toHaveLength(
      PAGE_SIZE,
    );
    expect(ids(listWords(db, { ...options, offset: PAGE_SIZE }))).toEqual([
      PAGE_SIZE + 1,
      PAGE_SIZE + 2,
    ]);
  });
});

describe("GET /api/words", () => {
  const get = (query: string) =>
    createApp(loaded()).request(`/api/words?${query}`);

  it("serves a filtered page", async () => {
    const res = await get(`today=${today}&status=due&level=1&q=a&offset=0`);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ total: 1, words: [{ id: 3 }] });
  });

  it("takes a list of parts of speech", async () => {
    const res = await get(`today=${today}&pos=pron,v`);

    expect(await res.json()).toMatchObject({ total: 1, words: [{ id: 1 }] });
  });

  it("needs only the date", async () => {
    const res = await get(`today=${today}`);

    expect(await res.json()).toMatchObject({ total: 5 });
  });

  it.each([
    "status=all",
    `today=${today}&status=other`,
    `today=${today}&level=11`,
    `today=${today}&offset=-1`,
    `today=${today}&pos=noun,other`,
  ])("rejects %s", async (query) => {
    expect((await get(query)).status).toBe(400);
  });
});

describe("hidden words", () => {
  const all = {
    today,
    level: null,
    classes: [],
    search: "",
    offset: 0,
  } as const;

  it("lists them only under the hidden filter", () => {
    const db = loaded();
    setHidden(db, 3, true);

    const page = listWords(db, { ...all, status: "all" });
    expect(ids(page)).toEqual([1, 2, 4, 501]);
    expect(page.counts).toMatchObject({
      all: 4,
      learning: 0,
      due: 0,
      hidden: 1,
    });
    for (const status of ["learning", "due"] as const) {
      expect(ids(listWords(db, { ...all, status }))).toEqual([]);
    }
    expect(listWords(db, { ...all, status: "hidden" }).words).toMatchObject([
      { id: 3, status: "hidden", attempts: 1 },
    ]);
  });

  it("restores a word as it was when unhidden", () => {
    const db = loaded();
    const before = listWords(db, { ...all, status: "all" });

    for (const id of [1, 2, 3]) {
      setHidden(db, id, true);
      setHidden(db, id, true);
    }
    for (const id of [1, 2, 3]) setHidden(db, id, false);

    expect(listWords(db, { ...all, status: "all" })).toEqual(before);
  });
});

describe("PUT /api/words/:id/hidden", () => {
  const put = (
    id: string,
    body: unknown,
    db = loaded(),
    type = "application/json",
  ) =>
    createApp(db).request(`/api/words/${id}/hidden`, {
      method: "PUT",
      headers: { "content-type": type },
      body: JSON.stringify(body),
    });

  it("hides and unhides a word", async () => {
    const db = loaded();
    const hidden = () =>
      listWords(db, {
        today,
        status: "hidden",
        level: null,
        classes: [],
        search: "",
        offset: 0,
      }).total;

    expect((await put("3", { hidden: true }, db)).status).toBe(204);
    expect(hidden()).toBe(1);
    expect((await put("3", { hidden: false }, db)).status).toBe(204);
    expect(hidden()).toBe(0);
  });

  it.each([
    ["999", { hidden: true }, 404],
    ["casa", { hidden: true }, 400],
    ["3", { hidden: "yes" }, 400],
    ["3", null, 400],
  ])("answers %s with %j by %i", async (id, body, status) => {
    expect((await put(id, body)).status).toBe(status);
  });

  it("rejects a body that is not declared as JSON", async () => {
    const res = await put("3", { hidden: true }, loaded(), "text/plain");

    expect(res.status).toBe(400);
  });
});
