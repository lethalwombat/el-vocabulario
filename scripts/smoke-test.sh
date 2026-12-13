#!/usr/bin/env bash
# Proves the database survives losing the container: write, stop, discard, restore.
set -euo pipefail
cd "$(dirname "$0")/.."

compose() { docker compose -p el-vocabulario-smoke -f compose.smoke.yaml "$@"; }
in_app() { compose exec -T app node --input-type=module -e "$1"; }

cleanup() {
  status=$?
  if [ "$status" -ne 0 ]; then compose logs --tail 40 app >&2 || true; fi
  compose down -v --remove-orphans >/dev/null 2>&1 || true
  exit "$status"
}
trap cleanup EXIT

wait_healthy() {
  for _ in $(seq 1 30); do
    if in_app 'const r = await fetch("http://localhost:3000/api/health"); process.exit(r.ok ? 0 : 1)' 2>/dev/null; then
      return 0
    fi
    sleep 1
  done
  echo "App did not become healthy" >&2
  return 1
}

compose build app
compose up -d azurite
compose run --rm -T --entrypoint node app --input-type=module - < scripts/create-blob-container.mjs

# Appends a marker row to the database inside the app container.
write_marker() {
  in_app "import { DatabaseSync } from 'node:sqlite';
  const db = new DatabaseSync('/data/app.db');
  db.exec('PRAGMA busy_timeout = 5000; CREATE TABLE IF NOT EXISTS smoke (marker TEXT)');
  db.prepare('INSERT INTO smoke VALUES (?)').run('$1');"
}

assert_markers() {
  in_app "import { DatabaseSync } from 'node:sqlite';
  const db = new DatabaseSync('/data/app.db', { readOnly: true });
  const found = db.prepare('SELECT marker FROM smoke ORDER BY rowid').all().map((r) => r.marker).join(' ');
  if (found !== '$1') { console.error('expected [$1], found [' + found + ']'); process.exit(1); }"
}

# Stop the app, discard its container and disk, and start a fresh one.
replace_app() {
  compose stop app
  compose rm -f app
  compose up -d app
  wait_healthy
}

echo "== first start, empty replica"
compose up -d app
wait_healthy
# On a brand-new database Litestream starts tracking on its first 1 s poll.
# Writes before that are not covered by the shutdown sync (docs/architecture.md).
sleep 3
write_marker first

echo "== fresh container restores from the replica"
replace_app
assert_markers "first"

echo "== write, then stop immediately so the shutdown sync has to carry it"
write_marker second
replace_app
assert_markers "first second"

echo "== unreachable replica must stop the app, not start it on an empty database"
compose rm -sf app
SMOKE_ACCOUNT_KEY=d3Jvbmcta2V5 compose up -d app
for _ in $(seq 1 60); do
  [ -z "$(compose ps -q --status running app)" ] && break
  sleep 1
done
if [ -n "$(compose ps -q --status running app)" ]; then
  echo "App is running despite a bad storage key" >&2
  exit 1
fi

echo "Smoke test passed"
