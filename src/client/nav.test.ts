import { describe, expect, it } from "vitest";
import { isHome, screenFor } from "./nav.ts";
import type { Run } from "./run.ts";

const run = (index: number) => ({ index, queue: [{}, {}] }) as Run;

describe("screenFor", () => {
  it.each([
    ["", null, "home"],
    ["#/", null, "home"],
    ["#/words", null, "words"],
    ["#/settings", run(0), "settings"],
    ["#/practice", run(1), "quiz:1"],
    ["#/practice", run(2), "summary"],
    // Reloaded during a session.
    ["#/practice", null, "home"],
    // Left with the back button, before the session is cleared.
    ["", run(1), "home"],
  ])("%s shows %#", (hash, session, screen) => {
    expect(screenFor(hash, session)).toBe(screen);
  });

  it("knows the addresses of the start page", () => {
    expect(["", "#", "#/"].every(isHome)).toBe(true);
    expect(isHome("#/words")).toBe(false);
  });
});
