import type { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";

export function createApp(db: DatabaseSync) {
  const app = new Hono();

  app.get("/api/health", (c) => {
    db.prepare("SELECT 1").get();
    return c.json({ status: "ok" });
  });

  return app;
}
