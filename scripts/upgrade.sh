#!/usr/bin/env bash
# Back up and upgrade a self-hosted Nexora production deployment.
#
# Usage:
#   scripts/upgrade.sh                 # backup, rebuild from source, restart, health check
#   scripts/upgrade.sh --pull          # backup, pull versioned images, restart, health check
#   SKIP_BACKUP=true scripts/upgrade.sh
#
# Environment overrides:
#   ENV_FILE               env file (default .env)
#   COMPOSE_FILE           compose file (default deploy/docker-compose.prod.yml)
#   COMPOSE_PROJECT_NAME   compose project name (default nexora)
#   NEXORA_VERSION         release tag for images (for example 1.0.0)
#   NEXORA_IMAGE_PREFIX    image registry prefix (default ghcr.io/mahanteshpatil1214)
#
# Flyway runs schema migrations automatically when the backend starts. Before
# upgrading, update the release files (git checkout <tag> or extract the new
# archive) and optionally set NEXORA_VERSION in .env. If anything fails, restore
# the pre-upgrade backup with scripts/restore.sh or redeploy the previous tag.
set -euo pipefail
# Keep POSIX paths such as /app intact when Git Bash invokes Windows docker.exe.
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

COMPOSE_FILE="${COMPOSE_FILE:-deploy/docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env}"
PROJECT_NAME="${COMPOSE_PROJECT_NAME:-nexora}"
USE_IMAGES="${USE_IMAGES:-false}"

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  sed -n '2,20p' "$0"
  exit 0
fi
while [[ $# -gt 0 ]]; do
  case "$1" in
    --pull) USE_IMAGES=true ;;
    *)
      echo "Unknown option: $1" >&2
      exit 2
      ;;
  esac
  shift
done

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required" >&2
  exit 1
fi
if [[ ! -f "$ROOT_DIR/$COMPOSE_FILE" ]]; then
  echo "Missing $COMPOSE_FILE" >&2
  exit 1
fi
if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE; run scripts/install.sh first" >&2
  exit 1
fi

COMPOSE=(docker compose -p "$PROJECT_NAME" -f "$COMPOSE_FILE" --env-file "$ENV_FILE")

if [[ "${SKIP_BACKUP:-false}" != "true" ]]; then
  echo "Taking a backup before upgrading..."
  COMPOSE_FILE="$COMPOSE_FILE" \
  ENV_FILE="$ENV_FILE" \
  COMPOSE_PROJECT_NAME="$PROJECT_NAME" \
    "$ROOT_DIR/scripts/backup.sh"
fi

if [[ "$USE_IMAGES" == "true" ]]; then
  echo "Pulling versioned images..."
  "${COMPOSE[@]}" pull
  "${COMPOSE[@]}" up -d --remove-orphans
else
  echo "Building and starting the upgraded stack..."
  "${COMPOSE[@]}" up -d --build --remove-orphans
fi

echo "Waiting for the backend health check..."
attempts=0
until "${COMPOSE[@]}" exec -T backend curl -fsS http://localhost:8080/actuator/health >/dev/null 2>&1; do
  attempts=$((attempts + 1))
  if (( attempts >= 60 )); then
    echo "Backend did not become healthy after the upgrade. Check the logs:" >&2
    echo "  ${COMPOSE[*]} logs backend caddy" >&2
    echo "Restore the backup or redeploy the previous release tag if needed." >&2
    exit 1
  fi
  sleep 3
done

echo
echo "Upgrade complete. Verify:"
echo "  ${COMPOSE[*]} ps"
echo "  https://<DOMAIN>"
