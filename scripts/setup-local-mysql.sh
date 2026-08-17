#!/usr/bin/env bash
# Setup local MySQL database for Flood Guardians (Ubuntu/Debian).
# Run: bash scripts/setup-local-mysql.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DB_NAME="${DB_NAME:-flood_guardians}"
APP_USER="${APP_USER:-flood_app}"
APP_PASS="${APP_PASS:-FloodApp@123}"

echo "Creating database and tables..."
if mysql -u root -e "SELECT 1" &>/dev/null; then
  mysql -u root < "$ROOT_DIR/sql/schema.sql"
  mysql -u root -e "CREATE USER IF NOT EXISTS '${APP_USER}'@'localhost' IDENTIFIED BY '${APP_PASS}';
    GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${APP_USER}'@'localhost';
    FLUSH PRIVILEGES;"
elif sudo mysql -u root -e "SELECT 1" &>/dev/null; then
  sudo mysql -u root < "$ROOT_DIR/sql/schema.sql"
  sudo mysql -u root -e "CREATE USER IF NOT EXISTS '${APP_USER}'@'localhost' IDENTIFIED BY '${APP_PASS}';
    GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${APP_USER}'@'localhost';
    FLUSH PRIVILEGES;"
else
  echo "Cannot connect as MySQL root. Run manually:"
  echo "  sudo mysql < sql/schema.sql"
  exit 1
fi

cat > "$ROOT_DIR/.env" <<EOF
PORT=3000
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=${APP_USER}
DB_PASSWORD=${APP_PASS}
DB_NAME=${DB_NAME}

JWT_SECRET=flood_guardians_dev_secret_change_in_production_32
JWT_EXPIRES_IN=1d
EOF

echo "Wrote .env with user ${APP_USER}"
cd "$ROOT_DIR"
npm run seed
echo "Done. Start with: npm run dev"
