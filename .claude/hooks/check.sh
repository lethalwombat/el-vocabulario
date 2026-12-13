#!/usr/bin/env bash
# Stop hook: if the working tree has changes, lint, typecheck and tests must pass.
input=$(cat)
# Already sent Claude back once this turn; do not loop.
[ "$(jq -r '.stop_hook_active // false' <<<"$input")" = "true" ] && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -d node_modules ] && [ -n "$(git status --porcelain)" ] || exit 0

if ! output=$(pnpm check 2>&1); then
  printf 'pnpm check failed:\n%s\n' "$(tail -n 40 <<<"$output")" >&2
  exit 2
fi
