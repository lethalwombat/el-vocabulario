import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";

describe("GET /api/health", () => {
  it("reports ok when the database answers", async () => {
    const app = createApp(openDatabase(":memory:"));

    const res = await app.request("/api/health");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
