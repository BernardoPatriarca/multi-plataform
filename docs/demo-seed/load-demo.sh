#!/usr/bin/env bash
# Creates a separate demo database, the demo user and the demo data.
# Never points at your own database: it uses its own Docker container and volume.
#
#   bash docs/demo-seed/load-demo.sh          # then: cd frontend && npm start
#
# Ports can be changed with DEMO_DB_PORT and DEMO_API_PORT. The frontend calls
# http://localhost:8080, so keep DEMO_API_PORT=8080 to use the app in the browser.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
source "$ROOT/docs/demo-seed/demo-user.env"
DB_PORT="${DEMO_DB_PORT:-55432}"
API_PORT="${DEMO_API_PORT:-8080}"
API="http://localhost:$API_PORT"

docker run -d --name prumo-demo-db -p "$DB_PORT:5432" \
  -e POSTGRES_DB=prumo_demo -e POSTGRES_USER=prumo -e POSTGRES_PASSWORD=prumo-demo \
  -v prumo-demo-db:/var/lib/postgresql postgres:18 >/dev/null
until docker exec prumo-demo-db pg_isready -U prumo -d prumo_demo >/dev/null 2>&1; do sleep 1; done

export DB_HOST=localhost DB_PORT DB_NAME=prumo_demo DB_USER=prumo DB_PASSWORD=prumo-demo \
  SERVER_PORT="$API_PORT" UPLOAD_DIR=/tmp/prumo-demo-uploads \
  JWT_SECRET="$(openssl rand -base64 48)"

start_backend() {
  (cd "$ROOT/backend" && DEMO_DATA="$1" ./mvnw -q spring-boot:run >"/tmp/prumo-demo-backend.log" 2>&1) &
  BACKEND_PID=$!
  until curl -s -o /dev/null "$API/auth/me"; do sleep 2; done
}

# 1. First start: creates the tables. The first registered user becomes ADMIN.
start_backend false
curl -sf -X POST "$API/auth/register" -H 'Content-Type: application/json' \
  -d "{\"nome\":\"Alex Morgan\",\"login\":\"$DEMO_LOGIN\",\"email\":\"$DEMO_LOGIN\",\"password\":\"$DEMO_PASSWORD\"}" >/dev/null
pkill -P "$BACKEND_PID" -f spring-boot || true; wait "$BACKEND_PID" 2>/dev/null || true
while curl -s -o /dev/null "$API/auth/me"; do sleep 1; done

# 2. Second start with DEMO_DATA=true: products, entries and movements in Alex's name.
start_backend true
echo "Demo running on $API (backend PID $BACKEND_PID). Login: $DEMO_LOGIN, password in demo-user.env"
wait "$BACKEND_PID"
