import { describe, expect, it } from "vitest";
import { formatElapsed } from "./format.ts";

const SECOND = 1000;
const HOUR = 3600 * SECOND;

describe("formatElapsed", () => {
  it.each([
    [0, "00:00:00"],
    [3 * HOUR + 12 * 60 * SECOND + 7999, "03:12:07"],
    [24 * HOUR - SECOND, "23:59:59"],
    [51 * HOUR + 12 * 60 * SECOND + 7 * SECOND, "2d 03:12:07"],
    [-5 * SECOND, "00:00:00"],
  ])("reads %i ms as %s", (ms, text) => {
    expect(formatElapsed(ms)).toBe(text);
  });
});
