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
  /** Correct answers in a row before this session. */
  streak: number;
};

export type Settings = {
  /** Correct answers in a row before a word counts as learned. */
  learnedAfter: number;
  /** ... is typed in mixed mode. */
  typedAfter: number;
  /** ... is asked English to Spanish. */
  reverseAfter: number;
  /** Days until the next review after 1, 2, 3, ... correct in a row. */
  gaps: number[];
  acceptMissingAccent: boolean;
  acceptMissingArticle: boolean;
  acceptSynonyms: boolean;
  typoRetry: boolean;
  repeatMissed: boolean;
};

export type Summary = {
  due: number;
  words: number;
  /** Words that can be asked in each level. Level 1 is first. */
  levelWords: number[];
  /** All-time, first answers only. */
  attempts: number;
  correct: number;
  learned: number;
  /** Days in a row with a finished session. */
  dayStreak: number;
  practisedToday: boolean;
  /** Milliseconds since 1970, or `null` if no time has been kept yet. */
  lastPracticeAt: number | null;
};

export type WordStatus = "new" | "learning" | "learned" | "skipped" | "hidden";

/** `due` overlaps learning and learned. */
export type StatusFilter = WordStatus | "all" | "due";

/** Broad part of speech: the `word_class` column. */
export type WordClass =
  | "noun"
  | "v"
  | "adj"
  | "adv"
  | "pron"
  | "num"
  | "prep"
  | "conj"
  | "interj"
  | "art";

export type WordItem = {
  id: number;
  /** With its article. */
  spanish: string;
  definition: string;
  status: WordStatus;
  level: number;
  pos: string;
  exampleEs: string;
  exampleEn: string;
  /** Both `null` until the word has been answered. */
  dueOn: string | null;
  streak: number | null;
  attempts: number;
  correct: number;
  lastAnswered: string | null;
};

export type WordsPage = {
  words: WordItem[];
  /** How many match, over all pages. */
  total: number;
  counts: Record<StatusFilter, number>;
};
