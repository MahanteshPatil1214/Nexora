#!/usr/bin/env bash
# Restore Nexora's PostgreSQL database and/or uploaded files from a backup
# produced by scripts/backup.sh.
#
# Usage:
#   scripts/restore.sh backups/nexora-db-<timestamp>.sql.gz [backups/nexora-uploads-<timestamp>.tar.gz]
#   COMPOSE_FILE=deploy/docker-compose.prod.yml ENV_FILE=.env COMPOSE_PROJECT_NAME=nexora \
#     scripts/restore.sh --yes backups/nexora-db-....sql.gz backups/nexora-uploads-....tar.gz
#
# Options:
#   --yes    skip the interactive confirmation prompt
#
# WARNING: restoring replaces the current database contents and overwrites
# uploaded files with the same names. Stop application traffic first (for
# example `docker compose stop backend frontend`) and take a fresh backup.
set -euo pipefail
# Keep POSIX paths such as /app intact when Git Bash invokes Windows docker.exe.
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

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

ASSUME_YES=false
FILES=()
for arg in "$@"; do
  case "$arg" in
    --yes|-y) ASSUME_YES=true ;;
    -h|--help)
      sed -n '2,20p' "$0"
      exit 0
      ;;
    -*)
      echo "Unknown option: $arg" >&2
      exit 2
      ;;
    *) FILES+=("$arg") ;;
  esac
done

if [[ ${#FILES[@]} -eq 0 ]]; then
  echo "Usage: $0 [--yes] <db-backup.sql.gz> [uploads-backup.tar.gz]" >&2
  exit 2
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "docker is required" >&2
  exit 1
fi

for file in "${FILES[@]}"; do
  if [[ ! -f "$file" ]]; then
    echo "Backup file not found: $file" >&2
    exit 1
  fi
done

# Verify checksums when a matching .sha256 file exists next to the backup.
for file in "${FILES[@]}"; do
  dir="$(cd "$(dirname "$file")" && pwd)"
  base="$(basename "$file")"
  sums="$(find "$dir" -maxdepth 1 -name 'nexora-*.sha256' -type f | sort | tail -n 1 || true)"
  if [[ -n "$sums" ]] && grep -q "  $base\$" "$sums"; then
    expected="$(awk -v f="$base" '$2 == f {print $1}' "$sums")"
    if command -v sha256sum >/dev/null 2>&1; then
      actual="$(sha256sum "$file" | awk '{print $1}')"
    elif command -v shasum >/dev/null 2>&1; then
      actual="$(shasum -a 256 "$file" | awk '{print $1}')"
    else
      actual="$expected"
    fi
    if [[ "$actual" != "$expected" ]]; then
      echo "Checksum mismatch for $file" >&2
      exit 1
    fi
    echo "Checksum OK: $base"
  fi
done

if [[ "$ASSUME_YES" != true ]]; then
  echo "This will overwrite the current database and uploaded files with:"
  printf '  %s\n' "${FILES[@]}"
  read -r -p "Continue? [y/N] " reply
  if [[ ! "$reply" =~ ^[Yy]$ ]]; then
    echo "Cancelled."
    exit 0
  fi
fi

for file in "${FILES[@]}"; do
  case "$file" in
    *.sql.gz)
      echo "Restoring database from $file..."
      gzip -dc "$file" | "${COMPOSE[@]}" exec -T postgres \
        sh -c 'psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
      ;;
    *.tar.gz)
      echo "Restoring uploaded files from $file..."
      # Use a one-off container so this also works while the backend service
      # is stopped (recommended during a restore). --no-deps avoids touching
      # the database, and --entrypoint bypasses the Java entrypoint.
      gzip -dc "$file" | "${COMPOSE[@]}" run --rm --no-deps -T --entrypoint sh \
        backend -c 'tar -C /app -xf -'
      ;;
    *)
      echo "Unrecognised backup file type: $file (expected .sql.gz or .tar.gz)" >&2
      exit 2
      ;;
  esac
done

echo "Restore complete. Start or restart the application stack and verify sign-in."
