#!/usr/bin/env bash
# Backup Nexora's PostgreSQL database and uploaded files.
#
# Usage:
#   scripts/backup.sh
#   COMPOSE_FILE=deploy/docker-compose.prod.yml ENV_FILE=.env COMPOSE_PROJECT_NAME=nexora scripts/backup.sh
#
# Environment overrides:
#   BACKUP_DIR       output directory (default: ./backups)
#   RETENTION_DAYS   delete backups older than this many days (default: 14, 0 = keep all)
#   COMPOSE_FILE     compose file (default: docker-compose.yml)
#   ENV_FILE         optional compose --env-file (for example .env for production)
#   COMPOSE_PROJECT_NAME  optional compose project name (default: compose file directory)
set -euo pipefail
# Keep POSIX paths such as /app intact when Git Bash invokes Windows docker.exe.
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
# Relative by default so the script works on Linux, macOS, WSL and Git Bash.
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.yml}"
COMPOSE=(docker compose)
if [[ -n "${COMPOSE_PROJECT_NAME:-}" ]]; then
  COMPOSE+=(-p "$COMPOSE_PROJECT_NAME")
fi
COMPOSE+=(-f "$COMPOSE_FILE")
if [[ -n "${ENV_FILE:-}" ]]; then
  COMPOSE+=(--env-file "$ENV_FILE")
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR" 2>/dev/null || true

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
db_file="$BACKUP_DIR/nexora-db-$timestamp.sql.gz"
uploads_file="$BACKUP_DIR/nexora-uploads-$timestamp.tar.gz"
tmp_db="$db_file.tmp"
tmp_uploads="$uploads_file.tmp"
cleanup() {
  rm -f "$tmp_db" "$tmp_uploads"
}
trap cleanup EXIT

echo "Backing up PostgreSQL database..."
"${COMPOSE[@]}" exec -T postgres sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --no-privileges' \
  | gzip -9 > "$tmp_db"
if [[ ! -s "$tmp_db" ]]; then
  echo "Database backup is empty; aborting" >&2
  exit 1
fi
mv "$tmp_db" "$db_file"

echo "Backing up uploaded files..."
"${COMPOSE[@]}" exec -T backend sh -c 'tar -C /app -czf - uploads' > "$tmp_uploads"
if [[ ! -s "$tmp_uploads" ]]; then
  echo "Uploads backup is empty; aborting" >&2
  exit 1
fi
mv "$tmp_uploads" "$uploads_file"

checksum_file="$BACKUP_DIR/nexora-$timestamp.sha256"
if command -v sha256sum >/dev/null 2>&1; then
  (cd "$BACKUP_DIR" && sha256sum "$(basename "$db_file")" "$(basename "$uploads_file")" > "$checksum_file")
elif command -v shasum >/dev/null 2>&1; then
  (cd "$BACKUP_DIR" && shasum -a 256 "$(basename "$db_file")" "$(basename "$uploads_file")" > "$checksum_file")
else
  echo "Warning: neither sha256sum nor shasum found; skipping checksums" >&2
fi

if [[ "$RETENTION_DAYS" =~ ^[0-9]+$ ]] && [[ "$RETENTION_DAYS" -gt 0 ]]; then
  echo "Pruning backups older than $RETENTION_DAYS days..."
  find "$BACKUP_DIR" -maxdepth 1 -type f \( \
    -name 'nexora-db-*.sql.gz' -o -name 'nexora-uploads-*.tar.gz' -o -name 'nexora-*.sha256' \
    \) -mtime +"$RETENTION_DAYS" -delete
fi

echo "Backup complete:"
echo "  $db_file"
echo "  $uploads_file"
if [[ -f "$checksum_file" ]]; then
  echo "  $checksum_file"
fi
