import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../server/rules.ts";
import type { Question } from "../server/types.ts";
import { advance, answer, startRun } from "./run.ts";

const question = (id: number) => ({ id }) as Question;

describe("run", () => {
  it("repeats a missed question until right, scoring the first try", () => {
    let run = startRun([question(1), question(2)], DEFAULT_SETTINGS);

    run = advance(answer(run, false));
    run = advance(answer(run, true));
    expect(run.queue[run.index]?.id).toBe(1);
    run = advance(answer(run, false));
    run = advance(answer(run, true));

    expect(run.index).toBe(run.queue.length);
    expect(run.marks).toEqual([false, true]);
    expect(run.missed.map((q) => q.id)).toEqual([1]);
  });

  it("does not repeat a missed question when repeats are off", () => {
    const settings = { ...DEFAULT_SETTINGS, repeatMissed: false };

    const run = advance(answer(startRun([question(1)], settings), false));

    expect(run.index).toBe(run.queue.length);
    expect(run.marks).toEqual([false]);
    expect(run.missed.map((q) => q.id)).toEqual([1]);
  });
});
