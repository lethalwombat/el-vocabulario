import { describe, expect, it } from "vitest";
import {
  checkCommitMessage,
  checkDescription,
  checkHeader,
  cleanCommitMessage,
} from "./conventions.ts";

describe("checkHeader", () => {
  it.each([
    "feat: add review queue",
    "fix(server): handle an empty deck",
    "feat(api)!: rename the health route",
    "docs: API notes",
    "docs: CLAUDE.md pointer",
  ])("accepts %s", (header) => {
    expect(checkHeader(header)).toEqual([]);
  });

  it.each([
    "Add review queue",
    "feature: add review queue",
    "feat add review queue",
    "feat:add review queue",
    "feat(Server): add review queue",
    "feat: Add review queue",
    "feat: add review queue.",
    `feat: ${"x".repeat(67)}`,
  ])("rejects %s", (header) => {
    expect(checkHeader(header)).toHaveLength(1);
  });

  it("accepts a header of exactly 72 characters", () => {
    expect(checkHeader(`feat: ${"x".repeat(66)}`)).toEqual([]);
  });
});

describe("checkCommitMessage", () => {
  it("accepts a body and trailers after a blank line", () => {
    const message =
      "fix: handle an empty deck\n\nWhy it broke.\n\nCo-Authored-By: A <a@example.com>\n";
    expect(checkCommitMessage(message)).toEqual([]);
  });

  it("requires the blank line", () => {
    expect(checkCommitMessage("fix: handle it\nWhy it broke.")).toHaveLength(1);
  });

  it("leaves merge commits alone", () => {
    expect(checkCommitMessage("Merge branch 'main' into feat/x")).toEqual([]);
  });

  it("ignores comments and the diff that git adds to the editor", () => {
    const raw = [
      "# Please enter the commit message",
      "fix: handle an empty deck",
      "# Changes to be committed:",
      "# ------------------------ >8 ------------------------",
      "diff --git a/x b/x",
    ].join("\n");
    expect(checkCommitMessage(cleanCommitMessage(raw))).toEqual([]);
  });
});

describe("checkDescription", () => {
  const filled =
    "## What changed\r\nA queue.\r\n\r\n## Why\r\nTo review.\r\n\r\n## How verified\r\n### Manual\r\nTried it.";

  it("accepts all three sections", () => {
    expect(checkDescription(filled)).toEqual([]);
  });

  it("reports every section of an untouched template", () => {
    const template =
      "## What changed\n<!-- a -->\n\n## Why\n<!-- b -->\n\n## How verified\n<!-- c -->\n";
    expect(checkDescription(template)).toHaveLength(3);
  });

  it("does not count the tool footer as content", () => {
    const body =
      "## What changed\nx\n## Why\ny\n## How verified\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)";
    expect(checkDescription(body)).toEqual([
      'description needs a "## How verified" section with content',
    ]);
  });

  it("rejects an empty description", () => {
    expect(checkDescription("")).toHaveLength(3);
  });
});
