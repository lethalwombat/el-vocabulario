import { describe, expect, it } from "vitest";
import type { Question } from "../server/types.ts";
import { advance, answer, startRun } from "./run.ts";

const question = (id: number) => ({ id }) as Question;

describe("run", () => {
  it("repeats a missed question until right, scoring the first try", () => {
    let run = startRun([question(1), question(2)]);

    run = advance(answer(run, false));
    run = advance(answer(run, true));
    expect(run.queue[run.index]?.id).toBe(1);
    run = advance(answer(run, false));
    run = advance(answer(run, true));

    expect(run.index).toBe(run.queue.length);
    expect(run.marks).toEqual([false, true]);
    expect(run.missed.map((q) => q.id)).toEqual([1]);
  });
});
