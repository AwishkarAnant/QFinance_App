#!/usr/bin/env bash
# Builds all Docker images for the Hot Food banking app (backend, frontend) without starting them.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Building Docker images (postgres pulled, backend + frontend built)"
docker compose build --pull

echo "==> Build complete. Images:"
docker compose images
