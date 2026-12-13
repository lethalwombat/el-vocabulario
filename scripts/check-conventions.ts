// Usage: check-conventions.ts commit-msg <file>   (the git hook)
//        check-conventions.ts pr                  (CI; reads the env below)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  checkCommitMessage,
  checkDescription,
  checkHeader,
  cleanCommitMessage,
} from "./conventions.ts";

function env(name: string): string {
  const value = process.env[name];
  if (value === undefined) throw new Error(`${name} is not set`);
  return value;
}

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8" });
}

function commitMessageProblems(file: string): string[] {
  const message = cleanCommitMessage(readFileSync(file, "utf8"));
  // Git aborts an empty message itself.
  return message.trim() === "" ? [] : checkCommitMessage(message);
}

function pullRequestProblems(): string[] {
  const range = `${env("BASE_SHA")}..${env("HEAD_SHA")}`;
  const commits = git("rev-list", "--no-merges", range)
    .split("\n")
    .filter(Boolean);

  return [
    ...checkHeader(env("PR_TITLE")).map((p) => `PR title: ${p}`),
    ...checkDescription(env("PR_BODY")).map((p) => `PR ${p}`),
    ...commits.flatMap((sha) =>
      checkCommitMessage(git("log", "-1", "--format=%B", sha)).map(
        (p) => `commit ${sha.slice(0, 7)}: ${p}`,
      ),
    ),
  ];
}

const [mode, file] = process.argv.slice(2);
let problems: string[];
if (mode === "commit-msg" && file) {
  problems = commitMessageProblems(file);
} else if (mode === "pr") {
  problems = pullRequestProblems();
} else {
  throw new Error("usage: check-conventions.ts commit-msg <file> | pr");
}

if (problems.length > 0) {
  console.error(problems.map((p) => `- ${p}`).join("\n"));
  console.error("See CONTRIBUTING.md.");
  process.exitCode = 1;
}
