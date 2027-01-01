# Nexora installation and upgrade guide

This guide covers installing, upgrading, backing up and restoring a self-hosted
Nexora release. For the local development quick start see the root
[README](../README.md). For the full production hardening checklist see
[PRODUCTION.md](PRODUCTION.md).

Release artifacts for **v1.0.0** are listed in
[releases/v1.0.0.md](releases/v1.0.0.md).

---

## 1. What you need

- A Linux host (Ubuntu 22.04/24.04 recommended, 2 vCPU / 2 GB RAM minimum) with
  Docker Engine and Docker Compose v2.
- A domain name with a DNS `A`/`AAAA` record pointing at the host.
- Inbound ports `80/tcp` and `443/tcp` (and `443/udp` for HTTP/3) open.
- Outbound HTTPS so Caddy can obtain TLS certificates and Docker can pull base
  images.

Get the release files in one of these ways:

**Option A - Git**

```bash
git clone https://github.com/MahanteshPatil1214/Nexora.git nexora
cd nexora
git checkout v1.0.0
```

**Option B - Offline release archive**

Download `nexora-1.0.0.tar.gz` and `nexora-1.0.0.sha256` from the
[GitHub release](https://github.com/MahanteshPatil1214/Nexora/releases/tag/v1.0.0),
verify and extract:

```bash
sha256sum -c nexora-1.0.0.sha256
tar -xzf nexora-1.0.0.tar.gz
cd nexora-1.0.0
```

The archive contains the full source tree, Dockerfiles, production Compose
stack, Caddyfile, scripts and documentation. It does not contain secrets,
`node_modules`, build output or git history.

---

## 2. Install on a server

From the release directory run:

```bash
chmod +x scripts/install.sh scripts/upgrade.sh scripts/backup.sh scripts/restore.sh
scripts/install.sh
```

The installer:

1. checks Docker and Compose v2;
2. asks for the public domain, admin email and (optionally) admin password;
3. generates strong values for `DB_PASSWORD`, `JWT_SECRET` and, if left blank,
   `ADMIN_PASSWORD`;
4. writes `.env` with mode `600` (never overwrites an existing `.env`);
5. builds and starts `postgres`, `backend`, `frontend` and `caddy` with the
   fixed Compose project name `nexora`;
6. waits for the backend health check and prints the URL and admin login.

Non-interactive example:

```bash
DOMAIN=nexora.example.edu \
ADMIN_EMAIL=admin@nexora.example.edu \
ADMIN_PASSWORD='<strong-password>' \
scripts/install.sh
```

Useful installer environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `DOMAIN` | *(required)* | Public hostname Caddy serves with automatic HTTPS |
| `ADMIN_EMAIL` | `admin@<domain>` | College Admin login email |
| `ADMIN_PASSWORD` | generated | College Admin password (8-72 chars) |
| `ADMIN_NAME` | `College Admin` | College Admin display name |
| `DB_PASSWORD` | generated | PostgreSQL password |
| `JWT_SECRET` | generated | JWT signing secret (at least 32 characters) |
| `CORS_ALLOWED_ORIGINS` | `https://<domain>` | Allowed browser origin(s), comma separated |
| `NEXORA_VERSION` | `1.0.0` | Image tag written to `.env` |
| `ENV_FILE` | `.env` | Alternative environment file path |
| `DEMO_DATA_ENABLED` | `false` | Seed sample demo data on an empty database |
| `DEMO_PASSWORD` | blank | Password for demo accounts (8-72 chars) |

Once the stack is up:

- App: `https://<DOMAIN>`
- Admin sign-in: `https://<DOMAIN>/login/admin`
- Health (inside the Compose network only):
  `docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env exec backend curl -fsS http://localhost:8080/actuator/health`
- Logs: `docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env logs -f caddy backend`

The generated `.env` is the source of truth for secrets on this host. Keep it
private and include it in your own secret backup process.

### Manual install (alternative)

```bash
cp .env.example .env
chmod 600 .env
# Edit .env: set DB_PASSWORD, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD,
# DOMAIN, CORS_ALLOWED_ORIGINS (and DEMO_DATA_ENABLED=false for production).
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env up -d --build
```

The production Compose file requires `DB_PASSWORD`, `JWT_SECRET`,
`ADMIN_PASSWORD`, `CORS_ALLOWED_ORIGINS` and `DOMAIN`; startup fails fast if any
are missing.

---

## 3. Compose file and versioned images

The production stack lives in:

```text
deploy/docker-compose.prod.yml
deploy/Caddyfile
```

Only Caddy publishes ports `80` and `443`. PostgreSQL, the API and the frontend
nginx container stay on the private Compose network.

The `backend` and `frontend` services have both an `image` tag and a local
`build` context. By default images are tagged as:

```text
ghcr.io/mahanteshpatil1214/nexora-backend:1.0.0
ghcr.io/mahanteshpatil1214/nexora-frontend:1.0.0
```

- **Build from source (default installer behaviour):**
  `docker compose ... up -d --build` builds the source and tags the images
  with the configured version.
- **Use published images:** the tag-driven GitHub Actions workflow builds and
  publishes versioned images to GHCR for each `v*` tag. Set `NEXORA_VERSION`
  (and `NEXORA_IMAGE_PREFIX` if you host images elsewhere) in `.env`, then run:

```bash
docker login ghcr.io   # only if the GHCR packages are private
scripts/upgrade.sh --pull
```

Example `.env` overrides:

```dotenv
NEXORA_VERSION=1.0.0
# NEXORA_IMAGE_PREFIX=ghcr.io/mahanteshpatil1214
```

---

## 4. Upgrade

1. Replace the release files on the host with the new release:

   ```bash
   git fetch --tags
   git checkout v1.0.0
   ```

   or extract the new archive into a new directory and copy the existing `.env`
   into it.

2. Update `NEXORA_VERSION` in `.env` if you are switching versions.

3. Run the upgrade script:

   ```bash
   scripts/upgrade.sh          # backup, rebuild from source, restart, health check
   scripts/upgrade.sh --pull   # backup, pull versioned images, restart, health check
   ```

`scripts/upgrade.sh` takes a backup with `scripts/backup.sh` first, then
recreates the stack and waits for the backend health check. Flyway applies any
new database migrations automatically during backend startup. Existing data in
the `nexora_postgres_data` and `nexora_uploads` volumes is preserved.

To skip the automatic pre-upgrade backup set `SKIP_BACKUP=true` (not
recommended).

### Rollback

- **Configuration or code rollback:** check out the previous release tag and run
  `scripts/upgrade.sh` again (older code only works if the new schema changes
  are backwards compatible; check the release notes).
- **Data rollback:** restore the pre-upgrade backup with `scripts/restore.sh`
  (see below), then deploy the previous release.

Never delete the `nexora_postgres_data`, `nexora_uploads` or `nexora_caddy_data`
volumes during an upgrade. Deleting `nexora_caddy_data` can hit Let's Encrypt
rate limits.

---

## 5. Backup and restore

Scripts:

- `scripts/backup.sh` dumps PostgreSQL and the uploads volume, gzips both,
  writes SHA-256 checksums and prunes backups older than `RETENTION_DAYS`
  (default 14).
- `scripts/restore.sh` restores a database dump and optionally the uploads
  archive. It verifies checksums when present and asks for confirmation unless
  `--yes` is passed.

Production usage (fixed project name `nexora`):

```bash
# Backup
COMPOSE_FILE=deploy/docker-compose.prod.yml \
ENV_FILE=.env \
COMPOSE_PROJECT_NAME=nexora \
scripts/backup.sh

# Restore (stop traffic first)
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env stop backend frontend
COMPOSE_FILE=deploy/docker-compose.prod.yml \
ENV_FILE=.env \
COMPOSE_PROJECT_NAME=nexora \
scripts/restore.sh --yes backups/nexora-db-<timestamp>.sql.gz backups/nexora-uploads-<timestamp>.tar.gz
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env start backend frontend
```

Schedule daily backups with cron, for example:

```cron
0 2 * * * cd /opt/nexora && COMPOSE_FILE=deploy/docker-compose.prod.yml ENV_FILE=.env COMPOSE_PROJECT_NAME=nexora BACKUP_DIR=/var/backups/nexora scripts/backup.sh >> /var/log/nexora-backup.log 2>&1
```

Copy backups off the host regularly. Backups contain personal data and password
hashes, so store them with restricted permissions and encryption.

Test a restore on a staging host before you rely on it. A restore is only
proven when the app starts, existing users can sign in and attachments open.

---

## 6. Offline / air-gapped installation

The release archive is self-contained for source code:

```bash
scripts/package-release.sh 1.0.0 v1.0.0
# -> dist/nexora-1.0.0.tar.gz and dist/nexora-1.0.0.sha256
```

For a host without internet access you also need the Docker base images
available locally. On a machine with internet access, save them:

```bash
docker pull postgres:17-alpine
docker pull maven:3.9-eclipse-temurin-21
docker pull eclipse-temurin:21-jre
docker pull node:22-alpine
docker pull nginx:1.27-alpine
docker pull caddy:2-alpine
docker save -o nexora-base-images.tar \
  postgres:17-alpine maven:3.9-eclipse-temurin-21 eclipse-temurin:21-jre \
  node:22-alpine nginx:1.27-alpine caddy:2-alpine
```

Transfer `nexora-1.0.0.tar.gz`, `nexora-1.0.0.sha256` and
`nexora-base-images.tar` to the offline host, then:

```bash
sha256sum -c nexora-1.0.0.sha256
docker load -i nexora-base-images.tar
tar -xzf nexora-1.0.0.tar.gz
cd nexora-1.0.0
scripts/install.sh
```

If the host must also build Maven/npm dependencies offline, build the
application images on a connected machine (`docker compose ... build`), save
them with `docker save` and load them on the offline host.

---

## 7. Troubleshooting

| Symptom | Check |
| --- | --- |
| Caddy cannot obtain a certificate | DNS for `DOMAIN` points at the host; ports 80/443 are open; outbound HTTPS works. |
| Backend container restarts | `docker compose ... logs backend`; validate `.env` has `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSWORD`, `DOMAIN`, `CORS_ALLOWED_ORIGINS`. |
| Admin sign-in fails | Confirm `ADMIN_EMAIL`/`ADMIN_PASSWORD` in `.env`; the startup seeder updates the admin to match `.env` on restart. |
| Forgot generated admin password | Read `ADMIN_PASSWORD` from `.env`. |
| Port already in use | Stop the service using 80/443 or host Nexora on a different host. |
| Reset local or demo data | Stop the stack and remove the volumes only if you intend to erase all data (`docker compose ... down -v`). |
