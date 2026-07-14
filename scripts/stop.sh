#!/usr/bin/env bash
# Stops the stack. Pass --volumes to also wipe the Postgres data volume.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "${1:-}" = "--volumes" ]; then
  echo "==> Stopping stack and removing volumes (all DB data will be lost)"
  docker compose down -v
else
  echo "==> Stopping stack (data volume preserved; use --volumes to also wipe it)"
  docker compose down
fi
