#!/usr/bin/env bash
# Starts the full stack (postgres + backend + nginx) via systemd.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Starting Hot Food banking stack"
sudo systemctl start postgresql banking-backend nginx

echo "==> Waiting for backend health check..."
for i in $(seq 1 60); do
  if curl -fs http://localhost:8080/actuator/health >/dev/null 2>&1; then
    echo "==> Backend is up."
    break
  fi
  sleep 2
  if [ "$i" -eq 60 ]; then
    echo "!! Backend did not become healthy in time. Check: ./scripts/logs.sh backend"
  fi
done

echo ""
echo "Stack is running:"
echo "  Frontend:      http://localhost/"
echo "  Backend API:   http://localhost:8080/api"
echo "  Swagger UI:    http://localhost:8080/swagger-ui/index.html"
echo "  Actuator:      http://localhost:8080/actuator/health"
echo "  Prometheus:    http://localhost:8080/actuator/prometheus"
echo ""
echo "Use ./scripts/logs.sh to tail logs, ./scripts/stop.sh to stop."
