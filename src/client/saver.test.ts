import { describe, expect, it } from "vitest";
import { createSaver } from "./saver.ts";

const result = (wordId: number) => ({
  wordId,
  correct: true,
  today: "2026-03-30",
  at: 1,
});

describe("saver", () => {
  it("keeps a failed result and sends it again in order", async () => {
    const sent: (number | string)[] = [];
    let online = false;
    let failed = false;
    const saver = createSaver(
      (value) => {
        failed = value;
      },
      async ({ wordId }) => {
        if (!online) throw new Error("offline");
        sent.push(wordId ?? "finished");
      },
    );

    expect(await saver.save(result(1))).toBe(false);
    expect(failed).toBe(true);
    online = true;
    await saver.save(result(2));
    online = false;
    await saver.save({ today: "2026-03-30", at: 2 });
    online = true;
    expect(await saver.flush()).toBe(true);

    expect(sent).toEqual([1, 2, "finished"]);
    expect(failed).toBe(false);
  });
});
