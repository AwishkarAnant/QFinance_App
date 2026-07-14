#!/usr/bin/env bash
# Restores the Postgres database from a backup file: ./scripts/restore-db.sh database/backups/bankingdb_XXXX.sql
set -euo pipefail
cd "$(dirname "$0")/.."

FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Usage: $0 <path-to-backup.sql>"
  echo "Available backups:"
  ls -1 database/backups/ 2>/dev/null || echo "  (none found in database/backups/)"
  exit 1
fi

echo "==> Restoring $FILE into bankingdb (existing data will be dropped)"
read -p "Are you sure? [y/N] " CONFIRM
if [ "$CONFIRM" != "y" ] && [ "$CONFIRM" != "Y" ]; then
  echo "Aborted."
  exit 1
fi

docker compose exec -T postgres psql -U banking_user -d bankingdb -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
docker compose exec -T postgres psql -U banking_user -d bankingdb < "$FILE"

echo "==> Restore complete."
