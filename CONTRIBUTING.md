# Contributing

These standards apply to everyone, including coding agents.

## Branches

Never commit to `main` directly. Name branches `type/short-description`, for
example `feat/review-queue`.

## Commits and PR titles

Both follow [Conventional Commits](https://www.conventionalcommits.org/):

```
type(scope)!: summary
```

| Type       | Use for                                     |
| ---------- | ------------------------------------------- |
| `feat`     | A new feature                               |
| `fix`      | A bug fix                                   |
| `docs`     | Documentation only                          |
| `style`    | Formatting, no change in behaviour          |
| `refactor` | Code change that neither fixes nor adds     |
| `perf`     | A speed or resource improvement             |
| `test`     | Tests only                                  |
| `build`    | Build, dependencies, container image        |
| `ci`       | CI workflows and repository checks          |
| `chore`    | Anything else that does not touch app code  |
| `revert`   | Undoing an earlier commit                   |

- `(scope)` is optional and lowercase, such as `server` or `client`.
- `!` marks a breaking change; explain it in the body.
- At most 72 characters, no capital first word (acronyms are fine), no final
  period.
- Leave a blank line between the header and any body.

## Pull requests

Fill in the three sections of the
[template](.github/pull_request_template.md): `What changed`, `Why` and
`How verified`. An agent that passes its own description to `gh pr create` must
keep these headings.

PRs are squash-merged, so the title and description become the commit on
`main`. Keep one topic per PR.

## Checks

- **Before a commit:** the `commit-msg` hook in `.githooks/` rejects a
  non-conforming message. `pnpm install` enables it. Do not skip it with
  `--no-verify`.
- **On the PR:** the `standards` job checks the title, the description and
  every commit. Editing the title or description runs it again.

If a commit that is already pushed fails the check, do not force-push: put the
work on a new branch with a corrected message and open a new PR.
