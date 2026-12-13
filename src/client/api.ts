import type {
  Mode,
  Question,
  StatusFilter,
  Summary,
  WordsPage,
} from "../server/types.ts";

/** The learner's own date, which review days are counted in. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

async function request(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res;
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
  search: string;
  offset: number;
}): Promise<WordsPage> {
  const query = new URLSearchParams({
    today: today(),
    status: options.status,
    level: String(options.level ?? ""),
    q: options.search,
    offset: String(options.offset),
  });
  const res = await request(`/api/words?${query}`);
  return (await res.json()) as WordsPage;
}

export type Result = { wordId: number; correct: boolean; today: string };

export async function sendResult(result: Result): Promise<void> {
  await request("/api/answers", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(result),
  });
}
