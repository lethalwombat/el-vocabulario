import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../server/rules.ts";
import type { Question } from "../server/types.ts";
import {
  advance,
  answer,
  combo,
  gains,
  isMilestone,
  retriesLeft,
  startRun,
} from "./run.ts";

const question = (id: number, streak = 0) => ({ id, streak }) as Question;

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

describe("progress within a session", () => {
  it("counts the retries left, and remembers the recovered words", () => {
    let run = startRun([question(1), question(2)], DEFAULT_SETTINGS);
    run = advance(answer(run, false));
    run = advance(answer(run, false));
    expect(retriesLeft(run)).toBe(2);

    run = advance(answer(run, true));

    expect(retriesLeft(run)).toBe(1);
    expect(run.recovered).toEqual([1]);
  });

  it.each([
    [[], 0],
    [[true, true, true], 3],
    [[true, false], 0],
    [[false, true, true], 2],
  ])("counts %j as %i in a row", (marks, count) => {
    expect(combo(marks)).toBe(count);
  });

  it("marks 5, 10 and every 10 after", () => {
    const counts = Array.from({ length: 31 }, (_, n) => n);
    expect(counts.filter(isMilestone)).toEqual([5, 10, 20, 30]);
  });

  it("separates newly learned words from those closer to it", () => {
    // Learned after 2: word 1 gets there, 2 is on the way, 3 already was.
    let run = startRun(
      [question(1, 1), question(2, 0), question(3, 2), question(4, 1)],
      DEFAULT_SETTINGS,
    );
    for (const right of [true, true, true, false]) {
      run = advance(answer(run, right));
    }

    const { learned, closer } = gains(run);

    expect(learned.map((q) => q.id)).toEqual([1]);
    expect(closer.map((q) => q.id)).toEqual([2]);
  });
});
