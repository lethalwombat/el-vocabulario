#!/usr/bin/env bash
# UserPromptSubmit hook: have Claude ask before acting on an unclear request.
# Whatever this prints is added to Claude's context for the prompt.

# Nobody can answer in CI, such as the pull request review.
[ -n "$CI" ] && exit 0

cat <<'EOF'
Before acting on this prompt, check that the request is clear. It is unclear if
two reasonable readings would lead to noticeably different work, or if a choice
only the user can make is missing (scope, behaviour, what counts as done), and
neither the conversation nor the repository settles it.

- Look in the repository first. Do not ask what you can find out yourself.
- If it is unclear, ask with AskUserQuestion before changing any file. Give
  concrete options, the recommended one first. Without that tool, ask in plain
  text and stop.
- For a minor choice with an obvious default, take it and say that you did.
- If it is clear, carry on without mentioning this check.
EOF
