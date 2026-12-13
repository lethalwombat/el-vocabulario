import type { DatabaseSync } from "node:sqlite";
import { type Context, Hono } from "hono";
import { type AuthOptions, createAuth } from "./auth.ts";
import { listWords, setHidden } from "./list.ts";
import {
  buildSession,
  recordAnswer,
  recordSession,
  summary,
} from "./practice.ts";
import { settingsError, WORD_CLASSES } from "./rules.ts";
import { loadSettings, saveSettings } from "./settings.ts";
import type { Mode, Settings, StatusFilter, WordClass } from "./types.ts";
import { LEVELS } from "./words.ts";

const MAX_COUNT = 100;
const MODES: Mode[] = ["mixed", "choice", "typing"];
const STATUSES: StatusFilter[] = [
  "all",
  "new",
  "learning",
  "learned",
  "due",
  "skipped",
  "hidden",
];

function isDay(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

/** Milliseconds since 1970. */
const isTime = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) > 0;

const bad = (c: Context, error: string) => c.json({ error }, 400);

// A JSON content type cannot be sent cross-site without a CORS preflight.
const isJson = (c: Context) =>
  c.req.header("content-type")?.startsWith("application/json");

/** Without `auth` there is no login, as in development. */
export function createApp(db: DatabaseSync, auth?: AuthOptions) {
  const app = new Hono();

  app.get("/api/health", (c) => {
    db.prepare("SELECT 1").get();
    return c.json({ status: "ok" });
  });

  // Routes registered above are public; those below need a signed-in browser.
  if (auth) {
    const { routes, guard } = createAuth(auth);
    app.route("/", routes);
    app.use("/api/*", guard);
  } else {
    app.post("/api/login", (c) => c.body(null, 204));
    app.post("/api/logout", (c) => c.body(null, 204));
  }

  app.get("/api/summary", (c) => {
    const today = c.req.query("today");
    if (!isDay(today)) return bad(c, "today must be a date");
    return c.json(summary(db, today));
  });

  app.get("/api/session", (c) => {
    const today = c.req.query("today");
    const mode = c.req.query("mode") as Mode;
    const count = Number(c.req.query("count"));
    const levels = (c.req.query("levels") ?? "").split(",").map(Number);
    if (!isDay(today)) return bad(c, "today must be a date");
    if (!MODES.includes(mode)) return bad(c, "unknown mode");
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
      return bad(c, `count must be 1 to ${MAX_COUNT}`);
    }
    if (!levels.every((n) => Number.isInteger(n) && n >= 1 && n <= LEVELS)) {
      return bad(c, `levels must be 1 to ${LEVELS}`);
    }
    return c.json(buildSession(db, { today, levels, count, mode }));
  });

  app.get("/api/words", (c) => {
    const today = c.req.query("today");
    const status = (c.req.query("status") ?? "all") as StatusFilter;
    const levelText = c.req.query("level");
    const level = levelText ? Number(levelText) : null;
    const offset = Number(c.req.query("offset") ?? 0);
    const search = c.req.query("q") ?? "";
    const posText = c.req.query("pos");
    const classes = (posText ? posText.split(",") : []) as WordClass[];
    if (!isDay(today)) return bad(c, "today must be a date");
    if (!STATUSES.includes(status)) return bad(c, "unknown status");
    if (
      level !== null &&
      !(Number.isInteger(level) && level >= 1 && level <= LEVELS)
    ) {
      return bad(c, `level must be 1 to ${LEVELS}`);
    }
    if (!Number.isInteger(offset) || offset < 0) {
      return bad(c, "offset must be 0 or more");
    }
    if (!classes.every((name) => WORD_CLASSES.includes(name))) {
      return bad(c, "unknown part of speech");
    }
    const query = { today, status, level, classes, search, offset };
    return c.json(listWords(db, query));
  });

  app.put("/api/words/:id/hidden", async (c) => {
    if (!isJson(c)) return bad(c, "expected JSON");
    const body = await c.req.json().catch(() => null);
    const { hidden } = (body ?? {}) as Record<string, unknown>;
    const wordId = Number(c.req.param("id"));
    if (!Number.isInteger(wordId) || typeof hidden !== "boolean") {
      return bad(c, "expected a word id and hidden");
    }
    if (!setHidden(db, wordId, hidden)) {
      return c.json({ error: "unknown word" }, 404);
    }
    return c.body(null, 204);
  });

  app.post("/api/answers", async (c) => {
    if (!isJson(c)) return bad(c, "expected JSON");
    const body = await c.req.json().catch(() => null);
    const { wordId, correct, today, at } = (body ?? {}) as Record<
      string,
      unknown
    >;
    if (
      typeof wordId !== "number" ||
      !Number.isInteger(wordId) ||
      typeof correct !== "boolean" ||
      !isDay(today) ||
      // A page loaded before times were kept sends none.
      !(at === undefined || isTime(at))
    ) {
      return bad(c, "expected wordId, correct, today and at");
    }
    if (!recordAnswer(db, { wordId, correct, today, at })) {
      return c.json({ error: "unknown word" }, 404);
    }
    return c.body(null, 204);
  });

  app.post("/api/sessions", async (c) => {
    if (!isJson(c)) return bad(c, "expected JSON");
    const body = await c.req.json().catch(() => null);
    const { today, at } = (body ?? {}) as Record<string, unknown>;
    if (!isDay(today) || !isTime(at)) return bad(c, "expected today and at");
    recordSession(db, { today, at });
    return c.body(null, 204);
  });

  app.get("/api/settings", (c) => c.json(loadSettings(db)));

  app.put("/api/settings", async (c) => {
    if (!isJson(c)) return bad(c, "expected JSON");
    const body = await c.req.json().catch(() => null);
    const error = settingsError(body);
    if (error) return bad(c, error);
    saveSettings(db, body as Settings);
    return c.body(null, 204);
  });

  return app;
}
