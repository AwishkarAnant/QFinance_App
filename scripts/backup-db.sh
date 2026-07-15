#!/usr/bin/env bash
# Dumps the Postgres database to database/backups/bankingdb_<timestamp>.sql
set -euo pipefail
cd "$(dirname "$0")/.."

BACKUP_DIR="database/backups"
mkdir -p "$BACKUP_DIR"
STAMP=$(date +%Y%m%d_%H%M%S)
OUT_FILE="$BACKUP_DIR/bankingdb_${STAMP}.sql"

echo "==> Backing up bankingdb to $OUT_FILE"
sudo -u postgres pg_dump -d bankingdb > "$OUT_FILE"

echo "==> Backup complete: $OUT_FILE ($(du -h "$OUT_FILE" | cut -f1))"
