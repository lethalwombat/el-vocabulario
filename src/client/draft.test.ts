import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../server/rules.ts";
import { hasChanges, step, toDraft } from "./draft.ts";

describe("hasChanges", () => {
  const draft = () => toDraft(DEFAULT_SETTINGS);

  it("is false until something differs", () => {
    expect(hasChanges(draft(), DEFAULT_SETTINGS)).toBe(false);
    expect(
      hasChanges({ ...draft(), learnedAfter: "02" }, DEFAULT_SETTINGS),
    ).toBe(false);
  });

  it.each([
    { learnedAfter: "3" },
    { typedAfter: "" },
    { typoRetry: false },
    { gaps: [step("1")] },
  ])("is true after %j", (change) => {
    expect(hasChanges({ ...draft(), ...change }, DEFAULT_SETTINGS)).toBe(true);
  });
});
