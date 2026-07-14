#!/usr/bin/env bash
# Tails logs for one service (backend|frontend|postgres) or all services if none given.
set -euo pipefail
cd "$(dirname "$0")/.."

SERVICE="${1:-}"

if [ -z "$SERVICE" ]; then
  docker compose logs -f --tail=200
else
  docker compose logs -f --tail=200 "$SERVICE"
fi
