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
- Load words: `pnpm import-words <dictionary.json>` (writes `data/app.db`; the
  word list is not licensed for redistribution, so never commit it)
- Run the built app: `pnpm build && pnpm start` (port 3000)
- One test by name: `pnpm test -t "reports ok"`

## Architecture

- `src/server/app.ts` validates requests; the logic is in `practice.ts`
  (sessions, review schedule), `list.ts` (word list) and `settings.ts`.
- The server picks a session's questions and sends them with their answers. The
  client grades them (`client/grade.ts`) and reports only `correct`.
- The client imports from the server: types from `types.ts`, and runtime values
  from `rules.ts`, which must stay pure (no Node imports).
- Review days are the learner's local date: the client sends `today`, and the
  server does not use its own clock for scheduling.
- `recordAnswer` ignores a word that is not yet due, so resending a result is
  safe. `client/saver.ts` relies on this when it retries.
- Routing is the URL hash (`client/nav.ts`). `App.tsx` holds the session state
  (`client/run.ts`), which does not survive a reload.
- A word's id is its frequency rank; a level is 500 ranks.
- There are no migrations. `schema.ts` runs `CREATE TABLE IF NOT EXISTS` on
  every start, so a new column needs its own repeatable, non-destructive step.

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
- When nothing is waiting on the owner, mark the PR ready for review yourself
  (`gh pr ready`) once CI passes; do not leave it in draft. See
  `CONTRIBUTING.md`.
- For a feature that touches several files, write a short spec in
  `docs/specs/` and agree it before implementing.
- This repository is public. No secrets, and no personal data, in commits.

## Definition of done

A request that changes the repository is done only when all of these hold:

1. A pull request is open for it.
2. All checks are green on the latest commit, including the Claude review, and
   each of its findings is fixed or answered. The review job passes even when it
   reports findings, so read its comments.
3. Everything in the spec is implemented: the file in `docs/specs/` if there is
   one, otherwise the request itself.
4. Ambiguities are resolved: ask the owner instead of guessing at a choice that
   is theirs to make.
5. The final report suggests follow-up work, if there is any worth doing.

If one of these cannot be met, say which and why instead of reporting the work
as done.

## Access

The app is deployed publicly behind one password (`server/auth.ts`). Register
new `/api` routes below the guard in `app.ts`; only health, login and logout are
public.
