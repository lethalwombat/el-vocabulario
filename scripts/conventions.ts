// Commit and pull request standards, described in CONTRIBUTING.md.

export const TYPES = [
  "feat",
  "fix",
  "docs",
  "style",
  "refactor",
  "perf",
  "test",
  "build",
  "ci",
  "chore",
  "revert",
];
export const MAX_HEADER_LENGTH = 72;
export const SECTIONS = ["What changed", "Why", "How verified"];

const HEADER = new RegExp(
  `^(?:${TYPES.join("|")})(?:\\([a-z0-9][a-z0-9./-]*\\))?!?: (\\S.*)$`,
);

/** Problems with a commit header or pull request title. */
export function checkHeader(header: string): string[] {
  const summary = HEADER.exec(header)?.[1];
  if (summary === undefined) {
    return [
      `"${header}" is not "type(scope)!: summary" with a type from: ${TYPES.join(", ")}`,
    ];
  }

  const problems: string[] = [];
  if (header.length > MAX_HEADER_LENGTH) {
    problems.push(
      `header is ${header.length} characters; the limit is ${MAX_HEADER_LENGTH}`,
    );
  }
  const firstWord = summary.split(/\s/)[0] ?? "";
  // "API" and "URLs" are fine; "Add" is not.
  if (/^\p{Lu}/u.test(firstWord) && !/^[\p{Lu}\d]{2,}s?\b/u.test(firstWord)) {
    problems.push(`summary must not start with a capital: "${firstWord}"`);
  }
  if (header.endsWith(".")) {
    problems.push("header must not end with a period");
  }
  return problems;
}

/** Problems with a whole commit message. */
export function checkCommitMessage(message: string): string[] {
  const [header = "", second = ""] = message.trimEnd().split(/\r?\n/);
  // Git writes these itself.
  if (header.startsWith("Merge ")) return [];

  const problems = checkHeader(header);
  if (second.trim() !== "") {
    problems.push("leave a blank line between the header and the body");
  }
  return problems;
}

/** Removes what git drops from a message being edited, before it is checked. */
export function cleanCommitMessage(raw: string): string {
  const [kept = ""] = raw.split(/^# -+ >8 -+$/m);
  return kept
    .split(/\r?\n/)
    .filter((line) => !line.startsWith("#"))
    .join("\n")
    .replace(/^\s*\n/, "");
}

/** Problems with a pull request description. */
export function checkDescription(body: string): string[] {
  const content = new Map<string, string>();
  let section = "";
  const visible = body.replace(/<!--[\s\S]*?(-->|$)/g, "");
  for (const line of visible.split(/\r?\n/)) {
    const heading = /^#{1,2}\s+(.*?)\s*$/.exec(line)?.[1];
    if (heading !== undefined) {
      section = heading.toLowerCase();
      content.set(section, content.get(section) ?? "");
    } else if (!line.startsWith("🤖 Generated with ")) {
      content.set(section, `${content.get(section) ?? ""}${line.trim()}`);
    }
  }

  return SECTIONS.filter((name) => !content.get(name.toLowerCase())).map(
    (name) => `description needs a "## ${name}" section with content`,
  );
}
