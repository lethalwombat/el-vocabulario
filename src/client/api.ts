import type {
  Mode,
  Question,
  Settings,
  StatusFilter,
  Summary,
  WordClass,
  WordsPage,
} from "../server/types.ts";
import { requireSignIn } from "./signin.ts";

/** The learner's own date, which review days are counted in. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/**
 * A request refused for want of a sign-in is sent again after one, so that
 * whatever made it carries on where it was.
 */
async function request(url: string, init?: RequestInit): Promise<Response> {
  let res = await fetch(url, init);
  while (res.status === 401) {
    await requireSignIn();
    res = await fetch(url, init);
  }
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res;
}

export async function login(
  password: string,
): Promise<"ok" | "wrong" | "blocked"> {
  // Not through `request`: here a 401 means the password is wrong.
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (res.ok) return "ok";
  if (res.status === 401) return "wrong";
  if (res.status === 429) return "blocked";
  throw new Error(`/api/login: ${res.status}`);
}

export async function logout(): Promise<void> {
  await request("/api/logout", {
    method: "POST",
    headers: { "content-type": "application/json" },
  });
}

export async function fetchSummary(): Promise<Summary> {
  const res = await request(`/api/summary?today=${today()}`);
  return (await res.json()) as Summary;
}

export async function fetchSession(options: {
  levels: number[];
  count: number;
  mode: Mode;
}): Promise<Question[]> {
  const query = new URLSearchParams({
    today: today(),
    levels: options.levels.join(","),
    count: String(options.count),
    mode: options.mode,
  });
  const res = await request(`/api/session?${query}`);
  return (await res.json()) as Question[];
}

export async function fetchWords(options: {
  status: StatusFilter;
  level: number | null;
  classes: WordClass[];
  search: string;
  offset: number;
}): Promise<WordsPage> {
  const query = new URLSearchParams({
    today: today(),
    status: options.status,
    level: String(options.level ?? ""),
    pos: options.classes.join(","),
    q: options.search,
    offset: String(options.offset),
  });
  const res = await request(`/api/words?${query}`);
  return (await res.json()) as WordsPage;
}

export async function setHidden(id: number, hidden: boolean): Promise<void> {
  await request(`/api/words/${id}/hidden`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ hidden }),
  });
}

export async function fetchSettings(): Promise<Settings> {
  const res = await request("/api/settings");
  return (await res.json()) as Settings;
}

export async function saveSettings(settings: Settings): Promise<void> {
  await request("/api/settings", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(settings),
  });
}

/** An answer or, without a word, a finished session. `at` is when it happened. */
export type Result = { today: string; at: number } & (
  | { wordId: number; correct: boolean }
  | { wordId?: never }
);

export async function sendResult(result: Result): Promise<void> {
  await request("wordId" in result ? "/api/answers" : "/api/sessions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(result),
  });
}
