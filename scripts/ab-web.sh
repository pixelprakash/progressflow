#!/usr/bin/env bash
# Both web versions side by side, on one local backend, for the A/B test.
#
#   v1 (blue and ink)   http://localhost:5181      student portal: /student
#   v2 (warm)           http://127.0.0.1:5182      student portal: /student
#
# The two addresses differ on purpose: browser cookies ignore the port, so two copies on one
# host name would share a sign-in. Nothing here touches the live site or its database.
# Usage: bash scripts/ab-web.sh     (Ctrl+C stops what this script started)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
V1_REF=redesign-studio-record
cd "$ROOT"
mkdir -p .versions

# v1 is the committed blue-and-ink code, checked out beside the working copy. It uses the same
# shared package, which v2 only adds to.
[ -d .versions/v1 ] || git worktree add --detach .versions/v1 "$V1_REF"
npm run build:shared >/dev/null
(cd .versions/v1/apps/web && npx vite build --outDir "$ROOT/.versions/dist-v1" --emptyOutDir --logLevel warn)
(cd apps/web && npx vite build --outDir "$ROOT/.versions/dist-v2" --emptyOutDir --logLevel warn)

pids=()
trap '[ ${#pids[@]} -gt 0 ] && kill "${pids[@]}" 2>/dev/null || true' EXIT
listening() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
wait_for() {
  for _ in $(seq 1 90); do listening "$1" && return 0; sleep 1; done
  echo "Nothing answered on port $1. See .versions/*.log" >&2
  exit 1
}
if ! listening 5433; then npm run dev:db >.versions/db.log 2>&1 & pids+=($!); wait_for 5433; fi
if ! listening 4000; then npm run dev:server >.versions/server.log 2>&1 & pids+=($!); wait_for 4000; fi

if [ ! -f .versions/ab-logins.txt ]; then npx tsx apps/server/scripts/seed-ab.ts; fi

(cd .versions/v1/apps/web && exec npx vite preview --outDir "$ROOT/.versions/dist-v1" --port 5181 --strictPort --host localhost) &
pids+=($!)
(cd apps/web && exec npx vite preview --outDir "$ROOT/.versions/dist-v2" --port 5182 --strictPort --host 127.0.0.1) &
pids+=($!)

echo
echo "v1 (blue and ink):  http://localhost:5181"
echo "v2 (warm):          http://127.0.0.1:5182"
echo "Logins and student codes: .versions/ab-logins.txt"
wait
