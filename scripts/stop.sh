#!/usr/bin/env bash
# Stops the app services. Pass --drop-db to also drop and recreate the database
# (reloading schema + seed data) since there is no container volume to wipe on a host VM.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Stopping backend and nginx (postgresql stays running as a shared host service)"
sudo systemctl stop banking-backend nginx

if [ "${1:-}" = "--drop-db" ]; then
  echo "==> Dropping and recreating bankingdb (all data will be lost)"
  sudo -u postgres psql -c "DROP DATABASE IF EXISTS bankingdb;"
  sudo -u postgres psql -c "CREATE DATABASE bankingdb OWNER banking_user;"
  sudo -u postgres psql -d bankingdb -f database/schema.sql
  sudo -u postgres psql -d bankingdb -f database/seed.sql
  echo "==> Database reset and re-seeded."
fi
