import type { Question, Settings } from "../server/types.ts";

/** A session in progress. Missed questions may join the end of the queue. */
export type Run = {
  queue: Question[];
  total: number;
  index: number;
  /** First attempts only: one entry per question. */
  marks: boolean[];
  missed: Question[];
  /** Ids of missed words answered right on a retry. */
  recovered: number[];
  /** As they were when the session started. */
  settings: Settings;
};

export const startRun = (questions: Question[], settings: Settings): Run => ({
  queue: questions,
  total: questions.length,
  index: 0,
  marks: [],
  missed: [],
  recovered: [],
  settings,
});

export const isFirstTry = (run: Run) => run.index < run.total;

export function answer(run: Run, correct: boolean): Run {
  const question = run.queue[run.index];
  if (!question) return run;
  const repeat = !correct && run.settings.repeatMissed;
  const queue = repeat ? [...run.queue, question] : run.queue;
  if (!isFirstTry(run)) {
    const recovered = correct ? [...run.recovered, question.id] : run.recovered;
    return { ...run, queue, recovered };
  }
  return {
    ...run,
    queue,
    marks: [...run.marks, correct],
    missed: correct ? run.missed : [...run.missed, question],
  };
}

export const advance = (run: Run): Run => ({ ...run, index: run.index + 1 });

/** Retries still to answer, the current one included. */
export const retriesLeft = (run: Run) => run.queue.length - run.index;

/** First-try answers in a row, up to the latest. */
export function combo(marks: boolean[]): number {
  return marks.length - 1 - marks.lastIndexOf(false);
}

export const COMBO_SHOWN = 3;
export const isMilestone = (count: number) =>
  count === 5 || (count > 0 && count % 10 === 0);

/**
 * Words answered right first time: those that reached the learned threshold in
 * this session, and those still on the way. Words learned before are neither.
 */
export function gains(run: Run): { learned: Question[]; closer: Question[] } {
  const { learnedAfter } = run.settings;
  const right = run.queue
    .slice(0, run.total)
    .filter((q, i) => run.marks[i] && q.streak < learnedAfter);
  return {
    learned: right.filter((q) => q.streak + 1 >= learnedAfter),
    closer: right.filter((q) => q.streak + 1 < learnedAfter),
  };
}
