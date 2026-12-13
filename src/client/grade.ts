import { DEFAULT_SETTINGS } from "../server/rules.ts";
import type { Answer, Settings } from "../server/types.ts";

/**
 * - `ok`: exactly right
 * - `fix`: right, with an accent or article missing
 * - `synonym`: another word with the same meaning
 * - `near`: one letter off
 */
export type Grade = "ok" | "fix" | "synonym" | "near" | "wrong";

export type Strictness = Pick<
  Settings,
  | "acceptMissingAccent"
  | "acceptMissingArticle"
  | "acceptSynonyms"
  | "typoRetry"
>;

/** Lower case, single spaces, and no accents. ñ is a letter, so it stays. */
function plain(text: string): string {
  return tidy(text)
    .normalize("NFD")
    .replace(/ñ/g, "ñ")
    .replace(/\p{M}/gu, "")
    .normalize("NFC");
}

const tidy = (text: string) =>
  text.toLowerCase().trim().replace(/\s+/g, " ").normalize("NFC");

// A headword such as "el, la" holds more than one form.
const forms = (answer: Answer) => answer.word.split(", ");

/** `strict`: the word is right, but the settings don't allow what's missing. */
function match(
  typed: string,
  answer: Answer,
  rules: Strictness,
): "ok" | "fix" | "strict" | null {
  const given = /^(el\/la|el|la) (.+)$/.exec(plain(typed));
  const article = given?.[1];
  const bare = given?.[2] ?? plain(typed);

  for (const form of forms(answer)) {
    // The headword may itself be "el" or "la".
    const word = plain(form);
    const whole = plain(typed) === word;
    if (!whole && bare !== word) continue;
    const spelled = tidy(typed).endsWith(tidy(form));
    const noArticle = whole && answer.article !== null;
    // Without a single article, either one is accepted.
    const single = answer.article === "el" || answer.article === "la";
    if (!whole && single && article !== answer.article) return null;
    if (
      (noArticle && !rules.acceptMissingArticle) ||
      (!spelled && !rules.acceptMissingAccent)
    ) {
      return "strict";
    }
    return spelled && !noArticle ? "ok" : "fix";
  }
  return null;
}

/** One letter added, dropped, changed or swapped with its neighbour. */
export function oneOff(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  ) {
    end++;
  }
  const left = a.slice(start, a.length - end);
  const right = b.slice(start, b.length - end);
  if (left.length <= 1 && right.length <= 1) return true;
  return (
    left.length === 2 && right.length === 2 && left === `${right[1]}${right[0]}`
  );
}

export function grade(
  typed: string,
  expected: Answer,
  synonyms: Answer[],
  rules: Strictness = DEFAULT_SETTINGS,
): Grade {
  const exact = match(typed, expected, rules);
  if (exact === "ok" || exact === "fix") return exact;
  const others = synonyms.map((other) => match(typed, other, rules));
  if (others.some((found) => found === "ok" || found === "fix")) {
    return rules.acceptSynonyms ? "synonym" : "wrong";
  }
  if (exact || others.includes("strict") || !rules.typoRetry) return "wrong";

  // Where accents count, a typo on top of a missing one is two mistakes.
  const fold = rules.acceptMissingAccent ? plain : tidy;
  const near = forms(expected).some((form) => {
    const word = fold(form);
    // A typo in a very short word is just a different word.
    if (word.length < 3) return false;
    const { article } = expected;
    const whole =
      article === "el" || article === "la" ? `${article} ${word}` : word;
    const given = fold(typed);
    // A wrong article is a gender mistake, not a typo.
    if (/^(el|la) /.test(given) && whole !== word) {
      return given.startsWith(`${article} `) && oneOff(given, whole);
    }
    if (!rules.acceptMissingArticle && article !== null) {
      const bare = /^(el\/la|el|la) (.+)$/.exec(given)?.[2];
      return article === "either" && bare !== undefined && oneOff(bare, word);
    }
    return oneOff(given, word);
  });
  return near ? "near" : "wrong";
}
