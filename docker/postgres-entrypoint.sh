#!/bin/sh
set -eu

# When no DB_PASSWORD is configured, Compose runs PostgreSQL with trust auth
# for local development. Data volumes created by older versions may still have
# a pg_hba.conf that requires scram-sha-256, so align it before PostgreSQL
# starts and local `docker compose up` keeps working without wiping data.
if [ "${POSTGRES_HOST_AUTH_METHOD:-trust}" = "trust" ] \
  && [ -n "${PGDATA:-}" ] \
  && [ -f "${PGDATA}/pg_hba.conf" ]; then
  sed -i -E \
    's/^(host[[:space:]]+all[[:space:]]+all[[:space:]]+all[[:space:]]+)[^[:space:]]+/\1trust/' \
    "${PGDATA}/pg_hba.conf"
fi

exec /usr/local/bin/docker-entrypoint.sh "$@"
