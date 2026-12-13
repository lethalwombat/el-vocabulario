import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app.ts";
import { openDatabase } from "./db.ts";

const port = Number(process.env.PORT ?? 3000);
const db = openDatabase(process.env.DATABASE_PATH ?? "data/app.db");
const app = createApp(db);

app.use("/*", serveStatic({ root: "./dist/client" }));

const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`Listening on http://localhost:${port}`);
});

// Container Apps sends SIGTERM before stopping a replica.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
    if ("closeAllConnections" in server) server.closeAllConnections();
  });
}
