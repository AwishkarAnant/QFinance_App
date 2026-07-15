#!/usr/bin/env bash
# One-time host VM provisioning: installs PostgreSQL, nginx, JDK 21 and Node.js,
# creates the database, and installs the systemd unit + nginx site.
# Run once per VM (as a user with sudo access): sudo ./scripts/install.sh
set -euo pipefail
cd "$(dirname "$0")/.."
REPO_DIR="$(pwd)"

if [ "$(id -u)" -ne 0 ]; then
  echo "This script must be run as root (e.g. sudo ./scripts/install.sh)" >&2
  exit 1
fi

echo "==> Installing PostgreSQL, nginx, OpenJDK 21"
apt-get update
apt-get install -y postgresql postgresql-contrib nginx openjdk-21-jdk-headless curl ca-certificates gnupg

if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node.js LTS (NodeSource)"
  curl -fsSL https://deb.nodesource.com/setup_lts.x | bash -
  apt-get install -y nodejs
fi

echo "==> Creating dedicated 'banking' service user"
id -u banking >/dev/null 2>&1 || useradd --system --home "$REPO_DIR" --shell /usr/sbin/nologin banking
chown -R banking:banking "$REPO_DIR"

echo "==> Creating PostgreSQL role and database"
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname = 'banking_user'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE ROLE banking_user WITH LOGIN PASSWORD 'banking_pass';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname = 'bankingdb'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE bankingdb OWNER banking_user;"

echo "==> Loading schema and seed data"
sudo -u postgres psql -d bankingdb -f "$REPO_DIR/database/schema.sql"
sudo -u postgres psql -d bankingdb -f "$REPO_DIR/database/seed.sql"

echo "==> Installing systemd unit"
sed "s#__REPO_DIR__#$REPO_DIR#" "$REPO_DIR/deploy/systemd/banking-backend.service" > /etc/systemd/system/banking-backend.service

if [ ! -f /etc/default/banking-backend ]; then
  echo "==> Installing default environment file (edit /etc/default/banking-backend to change secrets)"
  cp "$REPO_DIR/deploy/env/banking-backend.env.example" /etc/default/banking-backend
else
  echo "==> /etc/default/banking-backend already exists, leaving it untouched"
fi

echo "==> Installing nginx site"
cp "$REPO_DIR/deploy/nginx/banking.conf" /etc/nginx/sites-available/banking
ln -sf /etc/nginx/sites-available/banking /etc/nginx/sites-enabled/banking
rm -f /etc/nginx/sites-enabled/default
mkdir -p /var/www/banking
chown -R www-data:www-data /var/www/banking
nginx -t

echo "==> Reloading systemd and enabling services"
systemctl daemon-reload
systemctl enable postgresql banking-backend nginx

echo ""
echo "Provisioning complete. Next steps:"
echo "  1. Review/edit /etc/default/banking-backend (DB_PASSWORD, JWT_SECRET, CORS_ORIGINS)"
echo "  2. Run ./scripts/deploy.sh to build and deploy the app"
echo "  3. Run ./scripts/run.sh to start it"
