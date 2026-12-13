import { describe, expect, it } from "vitest";
import { enterFrom, isDoubleTap } from "./motion.ts";

describe("enterFrom", () => {
  it.each([
    ["home", "words", "forward"],
    ["words", "home", "back"],
    ["home", "quiz:0", "up"],
    ["summary", "quiz:0", "up"],
    ["quiz:0", "quiz:1", "next"],
    ["quiz:9", "summary", "up"],
    ["quiz:3", "home", "back"],
  ])("from %s to %s is %s", (previous, screen, enter) => {
    expect(enterFrom(previous, screen)).toBe(enter);
  });
});

describe("isDoubleTap", () => {
  it("ignores a tap just after the answer, but not a later one", () => {
    expect(isDoubleTap(1000, 1299)).toBe(true);
    expect(isDoubleTap(1000, 1300)).toBe(false);
  });
});
