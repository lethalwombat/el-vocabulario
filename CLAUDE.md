# El Vocabulario

Spanish vocabulary trainer for one user (the repo owner), learning from English.
TypeScript: React + Vite client, Hono on Node server, SQLite.

## Commands

- Install: `pnpm install`
- Run locally: `pnpm dev` (client on 5173, proxies `/api` to the server on 3000)
- All checks: `pnpm check` (lint, typecheck, tests)
- One test file: `pnpm test src/server/app.test.ts`
- Fix formatting and lint: `pnpm format`
- Container and database restore test: `pnpm smoke` (needs Docker)

## Conventions

- The server runs `.ts` files directly with Node's type stripping: no `enum`,
  `namespace` or parameter properties, and relative imports end in `.ts`.
- Use the built-in `node:sqlite`; do not add a native SQLite package.
- Client-only packages go in `devDependencies` (Vite bundles them), so the
  production image stays small.
- Tests sit next to the code as `*.test.ts` and use an in-memory database.

## Workflow

- Never commit to `main` directly: branch, open a pull request, let CI pass.
- Commits and PR titles follow Conventional Commits, and PR descriptions keep the
  template's headings: see `CONTRIBUTING.md`. Never skip the git hook.
- For a feature that touches several files, write a short spec in
  `docs/specs/` and agree it before implementing.
- This repository is public. No secrets, and no personal data, in commits.

## Before deploying

The app has no authentication yet. It must not be exposed publicly until the
password login in `docs/architecture.md` exists.
