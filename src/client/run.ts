import type { Question } from "../server/types.ts";

/** A session in progress. Missed questions join the end of the queue. */
export type Run = {
  queue: Question[];
  total: number;
  index: number;
  /** First attempts only: one entry per question. */
  marks: boolean[];
  missed: Question[];
};

export const startRun = (questions: Question[]): Run => ({
  queue: questions,
  total: questions.length,
  index: 0,
  marks: [],
  missed: [],
});

export const isFirstTry = (run: Run) => run.index < run.total;

export function answer(run: Run, correct: boolean): Run {
  const question = run.queue[run.index];
  if (!question) return run;
  const queue = correct ? run.queue : [...run.queue, question];
  if (!isFirstTry(run)) return { ...run, queue };
  return {
    ...run,
    queue,
    marks: [...run.marks, correct],
    missed: correct ? run.missed : [...run.missed, question],
  };
}

export const advance = (run: Run): Run => ({ ...run, index: run.index + 1 });
