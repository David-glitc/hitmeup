#!/usr/bin/env bash
# Run hitmeup on VPS with Coolify proxy network (when Coolify API deploy fails).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

SECRETS_FILE="${HITMEUP_SECRETS_FILE:-$ROOT/.hitmeup-secrets.env}"
if [[ ! -f "$SECRETS_FILE" ]]; then
  cat > "$SECRETS_FILE" <<EOF
SESSION_SECRET=$(openssl rand -hex 32)
ENCRYPTION_KEY=$(openssl rand -hex 32)
CRON_SECRET=$(openssl rand -hex 16)
MASTER_ADMIN_EMAIL=david@chessonchain.online
EOF
  chmod 600 "$SECRETS_FILE"
  echo "Wrote $SECRETS_FILE"
fi
# shellcheck disable=SC1090
source "$SECRETS_FILE"

export SESSION_SECRET ENCRYPTION_KEY CRON_SECRET MASTER_ADMIN_EMAIL

echo "Building image..."
docker build -t ghcr.io/david-glitc/hitmeup:latest \
  --build-arg NEXT_PUBLIC_PLATFORM_HOST=hitmeup.chessonchain.online \
  --build-arg NEXT_PUBLIC_SITE_DOMAIN=chessonchain.online .

docker compose -f docker-compose.coolify.yml down 2>/dev/null || true
docker compose -f docker-compose.coolify.yml up -d

CID=$(docker compose -f docker-compose.coolify.yml ps -q hitmeup)

if [[ -f ops/traefik-hitmeup.yaml ]]; then
  docker cp ops/traefik-hitmeup.yaml coolify-proxy:/traefik/dynamic/hitmeup.yaml
fi

echo "hitmeup running. Container: $CID"
echo "Add DNS: hitmeup.chessonchain.online → 109.205.181.119 (proxied)"
echo "Register in Coolify proxy or add traefik dynamic config for hitmeup.chessonchain.online → hitmeup:3000"
