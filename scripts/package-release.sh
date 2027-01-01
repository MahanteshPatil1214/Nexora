#!/usr/bin/env bash
# Build a source release archive from a git ref with a SHA-256 checksum.
#
# Usage:
#   scripts/package-release.sh [version] [git-ref]
#   scripts/package-release.sh 1.0.0 v1.0.0
#   scripts/package-release.sh v1.0.0
#
# Output:
#   dist/nexora-<version>.tar.gz
#   dist/nexora-<version>.sha256
#
# The archive contains the full tracked source tree needed to build and run
# Nexora (backend, frontend, Dockerfiles, Compose files, scripts and docs) and
# excludes ignored files such as .env, node_modules and build output.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

RAW_VERSION="${1:-1.0.0}"
VERSION="${RAW_VERSION#v}"
REF="${2:-}"
if [[ -z "$REF" ]]; then
  if git rev-parse -q --verify "refs/tags/v$VERSION" >/dev/null 2>&1; then
    REF="v$VERSION"
  elif git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null 2>&1; then
    REF="$VERSION"
  else
    REF="HEAD"
  fi
fi

if ! command -v git >/dev/null 2>&1; then
  echo "git is required" >&2
  exit 1
fi
if ! git rev-parse --verify "$REF" >/dev/null 2>&1; then
  echo "Unknown git ref: $REF" >&2
  exit 1
fi

OUT_DIR="${OUT_DIR:-$ROOT_DIR/dist}"
mkdir -p "$OUT_DIR"
ARCHIVE="$OUT_DIR/nexora-$VERSION.tar.gz"
CHECKSUM="$OUT_DIR/nexora-$VERSION.sha256"

git archive --format=tar.gz --prefix="nexora-$VERSION/" -o "$ARCHIVE" "$REF"
if command -v sha256sum >/dev/null 2>&1; then
  (cd "$OUT_DIR" && sha256sum "$(basename "$ARCHIVE")" > "$(basename "$CHECKSUM")")
elif command -v shasum >/dev/null 2>&1; then
  (cd "$OUT_DIR" && shasum -a 256 "$(basename "$ARCHIVE")" > "$(basename "$CHECKSUM")")
else
  echo "Warning: neither sha256sum nor shasum found; skipping checksum" >&2
fi

echo "Release archive: $ARCHIVE"
echo "Source ref: $REF"
if [[ -f "$CHECKSUM" ]]; then
  echo "Checksum: $CHECKSUM"
fi
