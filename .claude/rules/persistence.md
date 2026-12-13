---
paths:
  - "src/server/db*"
  - "src/server/**/*.sql"
  - "litestream.yml"
  - "Dockerfile"
  - "compose.smoke.yaml"
  - "scripts/**"
---

# Database and container rules

The database is SQLite on the container's ephemeral disk, replicated to Azure
Blob Storage by Litestream. Background: `docs/architecture.md`.

- Exactly one writer. Never configure more than one replica of the app.
- Never put the database on a network share (Azure Files, SMB, NFS).
- Keep the pragmas in `openDatabase`; Litestream depends on WAL mode.
- Schema changes must be safe to run against a restored production database:
  no drop-and-recreate, and never delete the database file.
- After changing any of these files, run `pnpm smoke` (needs Docker).
