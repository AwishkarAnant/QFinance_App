#!/usr/bin/env bash
# Tails logs for one service (backend|frontend|postgres) or all services if none given.
set -euo pipefail
cd "$(dirname "$0")/.."

SERVICE="${1:-}"

case "$SERVICE" in
  ""|all)
    journalctl -u banking-backend -u nginx -u postgresql -f -n 200
    ;;
  backend)
    journalctl -u banking-backend -f -n 200
    ;;
  frontend|nginx)
    journalctl -u nginx -f -n 200
    ;;
  postgres|postgresql)
    journalctl -u postgresql -f -n 200
    ;;
  *)
    echo "Usage: $0 [backend|frontend|postgres]" >&2
    exit 1
    ;;
esac
