#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PIDS=()

cleanup() {
  echo ""
  echo "Stopping all services..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}

trap cleanup EXIT INT TERM

run_service() {
  local name="$1"
  local dir="$2"
  shift 2

  echo "Starting $name..."
  (
    cd "$ROOT/$dir"
    "$@" 2>&1 | while IFS= read -r line; do
      printf '[%s] %s\n' "$name" "$line"
    done
  ) &

  PIDS+=($!)
}

echo "Nexus Exchange — starting all services"
echo "  API:      http://localhost:3000"
echo "  WebSocket http://localhost:3001"
echo "  Frontend: http://localhost:3002"
echo ""
echo "Press Ctrl+C to stop everything."
echo ""

run_service engine engine env WITH_SNAPSHOT=true bun run dev
run_service api    api    bun run dev
run_service ws     ws     bun run dev
run_service db     db     bun run dev
run_service db-cron db   bun run refresh:views
sleep 2
run_service mm     mm     bun run dev
run_service frontend frontend env PORT=3002 bun run dev

wait
