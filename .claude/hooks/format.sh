#!/usr/bin/env bash
# PostToolUse hook: format the file Claude just edited. Never blocks.
file=$(jq -r '.tool_input.file_path // empty')
biome="$CLAUDE_PROJECT_DIR/node_modules/.bin/biome"
case "$file" in "$CLAUDE_PROJECT_DIR"/*) ;; *) exit 0 ;; esac
[ -x "$biome" ] && [ -f "$file" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" &&
  "$biome" format --write --no-errors-on-unmatched --files-ignore-unknown=true "$file" >/dev/null 2>&1
exit 0
