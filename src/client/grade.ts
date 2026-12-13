import type { Answer } from "../server/types.ts";

/**
 * - `ok`: exactly right
 * - `fix`: right, with an accent or article missing
 * - `synonym`: another word with the same meaning
 * - `near`: one letter off
 */
export type Grade = "ok" | "fix" | "synonym" | "near" | "wrong";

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

function match(typed: string, answer: Answer): "ok" | "fix" | null {
  const given = /^(el\/la|el|la) (.+)$/.exec(plain(typed));
  const article = given?.[1];
  const bare = given?.[2] ?? plain(typed);

  for (const form of forms(answer)) {
    // The headword may itself be "el" or "la".
    const word = plain(form);
    const whole = plain(typed) === word;
    if (!whole && bare !== word) continue;
    const spelled = tidy(typed).endsWith(tidy(form));
    if (whole) return spelled && answer.article === null ? "ok" : "fix";
    // Without a single article, either one is accepted.
    if (answer.article === null || answer.article === "either") {
      return spelled ? "ok" : "fix";
    }
    if (article !== answer.article) return null;
    return spelled ? "ok" : "fix";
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
): Grade {
  const exact = match(typed, expected);
  if (exact) return exact;
  if (synonyms.some((other) => match(typed, other))) return "synonym";

  const near = forms(expected).some((form) => {
    const word = plain(form);
    // A typo in a very short word is just a different word.
    if (word.length < 3) return false;
    const { article } = expected;
    const whole =
      article === "el" || article === "la" ? `${article} ${word}` : word;
    const given = plain(typed);
    // A wrong article is a gender mistake, not a typo.
    if (/^(el|la) /.test(given) && whole !== word) {
      return given.startsWith(`${article} `) && oneOff(given, whole);
    }
    return oneOff(given, word);
  });
  return near ? "near" : "wrong";
}
