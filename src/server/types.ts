// Shapes shared with the client, which imports them as types only.

export type Mode = "mixed" | "choice" | "typing";

/** `either`: both el and la are right. `null`: no article is expected. */
export type Article = "el" | "la" | "either" | null;

export type Answer = { word: string; article: Article };

export type Question = {
  id: number;
  kind: "choice" | "typed";
  direction: "es-en" | "en-es";
  prompt: string;
  answer: string;
  exampleEs: string;
  exampleEn: string;
  /** Multiple choice only, the answer included. */
  options: string[];
  /** Typed only: the expected word, then others with a shared meaning. */
  expected: Answer;
  synonyms: Answer[];
};

export type Summary = {
  due: number;
  words: number;
  /** All-time, first answers only. */
  attempts: number;
  correct: number;
  learned: number;
};
