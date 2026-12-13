import type { Question, Settings } from "../server/types.ts";

/** A session in progress. Missed questions may join the end of the queue. */
export type Run = {
  queue: Question[];
  total: number;
  index: number;
  /** First attempts only: one entry per question. */
  marks: boolean[];
  missed: Question[];
  /** As they were when the session started. */
  settings: Settings;
};

export const startRun = (questions: Question[], settings: Settings): Run => ({
  queue: questions,
  total: questions.length,
  index: 0,
  marks: [],
  missed: [],
  settings,
});

export const isFirstTry = (run: Run) => run.index < run.total;

export function answer(run: Run, correct: boolean): Run {
  const question = run.queue[run.index];
  if (!question) return run;
  const repeat = !correct && run.settings.repeatMissed;
  const queue = repeat ? [...run.queue, question] : run.queue;
  if (!isFirstTry(run)) return { ...run, queue };
  return {
    ...run,
    queue,
    marks: [...run.marks, correct],
    missed: correct ? run.missed : [...run.missed, question],
  };
}

export const advance = (run: Run): Run => ({ ...run, index: run.index + 1 });
