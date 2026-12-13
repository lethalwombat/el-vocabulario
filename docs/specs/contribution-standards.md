# Spec: contribution standards

**Status:** agreed

## Goal

Every change follows one commit and pull request format, and a coding agent
that ignores the written rules is stopped by a check.

## Standards

**Commit header and PR title:** `type(scope)!: summary`

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`,
  `ci`, `chore`, `revert`.
- `(scope)` is optional and lowercase. `!` marks a breaking change.
- At most 72 characters, no capital first word (acronyms are fine), no final
  period.
- A commit body, if any, follows a blank line.

**PR description:** the sections `What changed`, `Why` and `How verified`, each
with real content.

**Branches:** `type/short-description`. Documented, not enforced.

## Enforcement

One dependency-free validator, `scripts/check-conventions.ts`, with tests, used
by:

| Layer      | What it checks                     | Covers                  |
| ---------- | ---------------------------------- | ----------------------- |
| Git hook   | Each commit message, as written    | Any agent or person     |
| CI         | PR title, description, all commits | Every PR; the real gate |

- The git hook lives in `.githooks/commit-msg`. `pnpm install` enables it
  through a `prepare` script that does nothing where git is absent (the Docker
  build).
- CI is a new workflow, `.github/workflows/pr-standards.yml`, with one job,
  `standards`. It also runs when a PR title or description is edited.
- Claude Code is denied `git commit --no-verify`. CI catches anything that
  slips past that.

## Guidance for agents and people

- `CONTRIBUTING.md`: the standards above.
- `.github/pull_request_template.md`: the three sections.
- `CLAUDE.md`: a short pointer under Workflow.
- `AGENTS.md`: a pointer for other coding agents.

## GitHub settings

Changed outside this repository's files:

- Allow squash merging only, using the PR title and description as the commit
  message, so `main` has one conventional commit per PR.
- Add `standards` to the required checks of the `Protect main` ruleset, once the
  workflow is on `main`.

## Not included

Existing history is not rewritten. No changelog or release automation.
