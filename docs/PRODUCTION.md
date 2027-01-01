# Nexora production guide

This guide covers deploying Nexora on a single Linux host with Docker Compose,
HTTPS via Caddy, monitoring, backups and the security controls added for
production use. Plain `docker compose up` for local development is unchanged.

> **Scope:** the deployment below targets one host running one backend
> instance. See [Known limitations](#known-limitations) before scaling out.

---

## 1. What the hardening adds

| Area | Behaviour |
| --- | --- |
| **Access tokens** | Short-lived HS256 JWTs (15 minutes in production). Each token embeds a `tv` claim matched against `users.token_version`, so bumping the version invalidates every existing access token immediately. |
| **Refresh tokens** | Opaque 48-byte random tokens stored only as SHA-256 hashes in `refresh_tokens`. `POST /api/auth/refresh` rotates the token on every use. Reusing an already revoked token is treated as theft: all active refresh tokens for that user are revoked and `token_version` is bumped so existing access tokens stop working immediately. Expired, revoked and inactive-account tokens are rejected. |
| **Sign-out & revocation** | `POST /api/auth/logout` revokes the supplied refresh token (idempotent). `POST /api/auth/logout-all` revokes every session. Changing your own password, an admin resetting a technician password, a role change, or the startup admin seeder changing the admin password all increment `token_version` and revoke refresh tokens. |
| **Login abuse protection** | After `LOGIN_MAX_FAILURES` failed sign-ins (default 5) an account is locked for `LOGIN_LOCKOUT_MINUTES` (default 15). More than `LOGIN_IP_MAX_FAILURES` failures (default 20) from one IP within `LOGIN_IP_WINDOW_MINUTES` (default 15) locks that IP too. Locked attempts return HTTP `429` with a `Retry-After` header. |
| **Endpoint rate limiting** | `POST /api/auth/login`, `/api/auth/register` and `/api/auth/refresh` share a per-IP budget of `RATE_LIMIT_AUTH_REQUESTS_PER_MINUTE` (default 30) and return JSON `429` with `Retry-After` when exceeded. |
| **Audit logging** | Security and admin events are written to `audit_logs`: sign-in success/failure/role mismatch/lockout, token refresh, logout/logout-all, registration, password change/reset, user creation, role changes, request creation/assignment/priority/status changes, department and category changes. Failed sign-ins are recorded in an independent transaction so they survive the rejected login. |
| **Monitoring** | Spring Boot Actuator exposes `/actuator/health`, `/actuator/info` and `/actuator/prometheus` (public, no secrets) plus other endpoints only to `ADMIN`. Backend and frontend containers have health checks. |
| **HTTPS** | `deploy/docker-compose.prod.yml` puts Caddy in front of the stack with automatic TLS certificates, HTTP→HTTPS redirect, HSTS and security headers. Only ports 80/443 are published. |
| **Backups** | `scripts/backup.sh` and `scripts/restore.sh` dump/restore PostgreSQL and the uploads volume, gzip the output, write SHA-256 checksums and prune old backups. |

---

## 2. Prerequisites

- A Linux host (2 vCPU / 2 GB RAM minimum recommended) with Docker Engine and
  Compose v2.
- A DNS `A`/`AAAA` record for your domain pointing at the host (for example
  `nexora.example.edu`).
- Inbound ports `80/tcp` and `443/tcp` (and `443/udp` for HTTP/3) open in the
  firewall/security group.
- Outbound HTTPS so Caddy can obtain certificates from Let's Encrypt.

---

## 3. Production deployment

### 3.1 Prepare the environment file

```bash
cp .env.example .env
chmod 600 .env
```

Edit `.env` and set every value marked required below:

```dotenv
DB_NAME=nexora
DB_USER=nexora
DB_PASSWORD=<strong-database-password>

# At least 32 bytes; generate with: openssl rand -base64 48
JWT_SECRET=<long-random-secret>

ADMIN_NAME=College Admin
ADMIN_EMAIL=admin@your-domain.example
ADMIN_PASSWORD=<strong-admin-password>

DOMAIN=nexora.example.edu
CORS_ALLOWED_ORIGINS=https://nexora.example.edu

JWT_EXPIRATION_MINUTES=15
JWT_REFRESH_EXPIRATION_DAYS=14
SWAGGER_ENABLED=false
```

The production compose file uses Compose's `${VAR:?message}` syntax for
`DB_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSWORD`, `CORS_ALLOWED_ORIGINS` and
`DOMAIN`, so the stack refuses to start if any of them is missing. Never commit
`.env`.

Because the app is served from the same origin through Caddy, set
`CORS_ALLOWED_ORIGINS` to the public HTTPS origin (required by the compose
check even though same-origin requests do not need CORS).

### 3.2 Start the stack

```bash
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env up -d --build
```

- The fixed project name `-p nexora` gives predictable volume names
  (`nexora_postgres_data`, `nexora_uploads`, `nexora_caddy_data`) and matches
  the backup/restore commands below.
- `postgres` enforces `scram-sha-256` authentication and is not published to the
  host.
- `backend` and `frontend` are internal only; their health checks gate startup.
- `caddy` publishes `80` and `443` and terminates TLS. It proxies `/api/*` to
  `backend:8080` and everything else to `frontend:80` (the React SPA).

Check status and logs:

```bash
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env ps
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env logs -f caddy backend
```

Verify:

```bash
# Health check inside the private network (port 8080 is not published)
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env exec backend \
  curl -fsS http://localhost:8080/actuator/health

# Public SPA over HTTPS (Caddy terminates TLS)
curl -I https://nexora.example.edu
```

Sign in as the seeded admin at `https://nexora.example.edu/login/admin`. If
`ADMIN_PASSWORD` was left blank, a generated password is printed once in the
backend logs:

```bash
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env logs backend | grep "generated password"
```

### 3.3 How requests flow

```
Browser ──HTTPS (Caddy :443)──► /api/*  ──► backend:8080 (Spring Boot)
                              └─ else   ──► frontend:80  (nginx + React SPA)
PostgreSQL, backend, frontend are only reachable on the internal Compose network.
```

Caddy sets `X-Forwarded-For`, `X-Forwarded-Proto` and `Host`; the backend
trusts them via `server.forward-headers-strategy=framework` in the `prod`
profile, which is also what rate limiting and audit logs use for client IPs.

### 3.4 HTTPS notes

- Caddy stores certificates and ACME account data in the `caddy_data` volume.
  Keep that volume across restarts to avoid re-issuing certificates.
- **Do not** delete `caddy_data` casually: Let's Encrypt rate-limits repeated
  certificate issuance.
- For a staging hostname that is not publicly resolvable, Caddy uses its
  internal CA automatically for `localhost`; set `DOMAIN` to your real hostname
  in production so a public certificate is issued.
- Security headers (HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`) are set by Caddy. The bundled nginx
  config also sends baseline headers for local/non-Caddy use.

### 3.5 Security operations

- **Rotate `JWT_SECRET`:** generate a new secret and restart the backend. All
  existing access and refresh tokens become unusable; users sign in again.
- **Rotate `ADMIN_PASSWORD`:** update `.env` and restart the backend. The
  startup seeder updates the stored hash and bumps `token_version`, signing out
  existing admin sessions.
- **Locked-out user:** locks expire automatically. Restarting the backend clears
  in-memory counters. To force sign-out of a user, change their password (their
  own Profile page or the admin reset for technicians) or change their role.
- **Audit log:** sign in as College Admin and open **Audit Log** in the
  navigation menu, or call `GET /api/audit-logs?action=&actor=&entityType=&page=&size=`.
  `action` and `entityType` are matched case-insensitively; `actor` searches
  email substrings. Results are newest first, up to 100 per page.
- **Swagger:** `SWAGGER_ENABLED=false` in production hides `/swagger-ui.html`
  and `/v3/api-docs`.
- **Demo mode:** `deploy/docker-compose.prod.yml` defaults
  `DEMO_DATA_ENABLED=false`, so production never seeds sample data and
  `/api/demo/login` refuses to issue sessions. Keep it disabled on shared
  deployments; local `docker compose up` enables demo data only on an empty
  database for evaluation.

---

## 4. Monitoring

The backend exposes Prometheus-format metrics at `/actuator/prometheus` and a
liveness/readiness health endpoint at `/actuator/health` (health details are
hidden unless `MANAGEMENT_HEALTH_DETAILS=always` is set). Both are permitted
without authentication because they contain no user data or credentials; all
other Actuator endpoints require an `ADMIN` access token.

### 4.1 Quick local stack

```bash
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
```

Prometheus starts on <http://127.0.0.1:9090> and scrapes `backend:8080` every
15 seconds. Configuration lives in `monitoring/prometheus.yml` and baseline
alert rules in `monitoring/alerts.yml` (backend down, 5xx ratio > 5%, p95
latency > 1.5 s, JVM heap > 90%).

### 4.2 Production monitoring

- From the host or an external Prometheus server, scrape the backend over the
  Compose network or expose `/actuator/prometheus` through an authenticated
  reverse-proxy path. Do **not** publish port 8080 publicly.
- Example external Prometheus job:

  ```yaml
  scrape_configs:
    - job_name: nexora-backend
      metrics_path: /actuator/prometheus
      static_configs:
        - targets: ["nexora.example.edu:443"]
      scheme: https
  ```

  (Only works if you route `/actuator/prometheus` through Caddy; by default the
  Caddyfile forwards `/api/*` to the backend. Add a dedicated handle if you
  want this, ideally restricted by source IP.)
- Route `NexoraBackendDown` and `NexoraHighServerErrorRate` to your alerting
  channel (Alertmanager, Grafana, or an uptime checker hitting
  `https://<domain>/api/...`).
- Container health is reported by Docker (`docker compose ps`) and can be
  scraped with cAdvisor/node_exporter if desired.
- For structured logs, collect container stdout/stderr with your platform's log
  driver. Do not log request bodies, passwords or tokens.

---

## 5. Backups and restore

Backups include **database rows** (including password hashes, refresh-token
hashes and audit logs) and **uploaded photos**, so store them encrypted and
access-controlled.

### 5.1 Take a backup

Local stack:

```bash
scripts/backup.sh
```

Production stack:

```bash
COMPOSE_FILE=deploy/docker-compose.prod.yml ENV_FILE=.env COMPOSE_PROJECT_NAME=nexora \
  RETENTION_DAYS=14 scripts/backup.sh
```

Outputs in `./backups` (ignored by git, directory mode `700`):

- `nexora-db-<UTC timestamp>.sql.gz` — `pg_dump` with `--clean --if-exists`
- `nexora-uploads-<UTC timestamp>.tar.gz` — `/app/uploads` from the backend container
- `nexora-<UTC timestamp>.sha256` — checksums for both files

`RETENTION_DAYS` (default 14, `0` disables pruning) deletes older backup files.
Copy backups off the host (for example `rclone`, `aws s3 cp`, or your backup
appliance) and test restores periodically.

Example cron job (daily at 02:15, off-site copy at 02:45):

```cron
15 2 * * * cd /opt/nexora && COMPOSE_FILE=deploy/docker-compose.prod.yml ENV_FILE=.env COMPOSE_PROJECT_NAME=nexora RETENTION_DAYS=14 scripts/backup.sh >> /var/log/nexora-backup.log 2>&1
45 2 * * * rclone copy /opt/nexora/backups remote:nexora-backups --include 'nexora-*'
```

### 5.2 Restore

Stop application containers first so nothing writes during the restore:

```bash
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env stop backend frontend caddy
```

Restore (checksums are verified automatically when a matching
`nexora-*.sha256` file is present):

```bash
COMPOSE_FILE=deploy/docker-compose.prod.yml ENV_FILE=.env COMPOSE_PROJECT_NAME=nexora \
  scripts/restore.sh backups/nexora-db-<timestamp>.sql.gz backups/nexora-uploads-<timestamp>.tar.gz
```

The script asks for confirmation (`--yes` skips it), pipes the SQL into `psql`
with `ON_ERROR_STOP=1`, and extracts uploads into `/app/uploads`. Then start the
stack again and verify sign-in and an attachment download:

```bash
docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env start backend frontend caddy
```

Notes:

- Restoring a database dump replaces current data; take a fresh backup first.
- The uploads restore overwrites files with the same names but does not delete
  newer files that are absent from the archive. Clear the volume first if you
  need an exact restore.
- Refresh-token hashes are included in the dump, so sessions issued before the
  backup may become valid again if the backup is restored. Changing passwords
  or rotating `JWT_SECRET` after a restore invalidates them.

---

## 6. Upgrades and rollback

1. Take a backup (`scripts/backup.sh`).
2. Pull the new code and build: `docker compose -p nexora -f deploy/docker-compose.prod.yml --env-file .env up -d --build`.
3. Flyway migrations run automatically on backend start; watch
   `docker compose ... logs -f backend` until the health check passes.
4. Verify `/actuator/health`, sign-in, and a request list.
5. To roll back code, check out the previous tag/commit and rebuild. Flyway
   migrations are forward-only; restore the database backup if a migration must
   be reverted.

---

## 7. Known limitations

- **Single instance:** rate-limit and login-attempt state is in memory per
  backend process, and the refresh-token/session design assumes one database.
  Running multiple backend replicas requires moving counters to a shared store
  (for example Redis) and sticky or shared rate-limit handling.
- **Audit log immutability:** `audit_logs` is append-only in the application
  (there is no update/delete API), but a database administrator can still modify
  it. Ship audit logs to a write-once store if you need stronger guarantees.
- **No email delivery:** password reset is admin-driven for technicians and
  self-service via the current password for everyone; there is no email-based
  forgot-password flow.
- **No MFA / SSO:** authentication is email + password with JWT.
- **Uploads on local volume:** uploaded photos live on the `nexora_uploads`
  Docker volume. Back them up with the script or move to object storage for
  multi-host deployments.
- **Client IP trust:** `X-Forwarded-For` is trusted from the reverse proxy.
  Ensure ports 8080/5173 are not exposed directly to untrusted networks
  (production compose already keeps them internal).
- **Multiple browser tabs:** refresh tokens rotate on every use. Two tabs
  refreshing at the exact same instant can trigger reuse detection and sign the
  user out; within one tab requests are queued behind a single refresh promise.
- **No built-in log shipping or WAF/DDoS protection:** put the host behind your
  provider's firewall and collect container logs centrally if required.

---

## 8. Local development still works the same

Plain `docker compose up` needs no `.env`: PostgreSQL uses trust auth on the
private network, the backend creates an ephemeral JWT key, and the admin
password is generated and printed once if `ADMIN_PASSWORD` is blank. Do not use
that mode for shared or internet-facing deployments.
