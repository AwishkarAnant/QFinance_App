#!/usr/bin/env bash
# Builds the backend jar and frontend static bundle, deploys them, and restarts services.
# Run after ./scripts/install.sh has provisioned the host once.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO_DIR="$(pwd)"

echo "==> Building backend (mvn package)"
mvn -f "$REPO_DIR/backend/pom.xml" package -DskipTests

echo "==> Building frontend (npm run build)"
npm --prefix "$REPO_DIR/frontend" ci
npm --prefix "$REPO_DIR/frontend" run build

echo "==> Deploying frontend static files to /var/www/banking"
sudo rsync -a --delete "$REPO_DIR/frontend/dist/" /var/www/banking/
sudo chown -R www-data:www-data /var/www/banking

echo "==> Restarting backend and reloading nginx"
sudo systemctl restart banking-backend
sudo systemctl reload nginx

echo "==> Deploy complete."
