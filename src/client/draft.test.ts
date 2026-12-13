import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../server/rules.ts";
import { fromDraft, hasChanges, step, toDraft, without } from "./draft.ts";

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

describe("without", () => {
  it("leaves removed steps out of what is saved", () => {
    const draft = {
      ...toDraft(DEFAULT_SETTINGS),
      gaps: [step("1"), step("7")],
    };
    const [first] = draft.gaps;
    expect(fromDraft(without(draft, [first?.key ?? -1])).gaps).toEqual([7]);
  });
});
