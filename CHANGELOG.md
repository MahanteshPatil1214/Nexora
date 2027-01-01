# Changelog

All notable changes to Nexora are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2027-01-01

First product release of **Nexora Campus Desk**: a self-hosted campus maintenance
request platform for colleges and facility teams.

### Added

- Role-based request workflow for Students (`REQUESTER`), Technicians (`TECHNICIAN`) and
  College Admins (`ADMIN`), with enforced state transitions from `OPEN` through
  `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `REOPENED`, `REJECTED` and `CANCELLED`.
- Student registration, role-specific sign-in portals, personal dashboards, photo
  attachments (JPG/PNG validation, 5 MB limit), comments, duplicate-request warnings and
  request history timelines.
- Technician work queue with start/resolve flow and resolution notes.
- College Admin tools for assigning technicians, managing priorities, users, roles,
  departments, categories, technician workload, recurring-issue reports and an append-only
  audit log.
- Public landing page at `/` with role-based sign-in and registration entry points.
- Optional demo mode (`DEMO_DATA_ENABLED=true`): seeds sample departments, categories, three
  students, three technicians, a dedicated demo admin and 19 requests across every workflow
  status with comments and history on an empty database. Disabled by default, enabled on
  empty local `docker compose up` databases and always off by default in production.
- One-click demo login on `/login` and the role sign-in pages (`Try as Student`,
  `Try as Technician`, `Try as College Admin`) via `/api/demo/accounts` and
  `/api/demo/login`, which return no accounts and issue no sessions unless demo mode is on.
- Responsive radial speed-dial navigation across mobile, tablet and desktop breakpoints.
- REST API documented with OpenAPI / Swagger UI.
- Production deployment stack with Docker Compose, Caddy automatic HTTPS, PostgreSQL 17,
  persistent volumes for database and uploads, health checks and security headers.
- One-command installer (`scripts/install.sh`), upgrade script (`scripts/upgrade.sh`),
  backup/restore scripts (`scripts/backup.sh`, `scripts/restore.sh`) and release archive
  builder (`scripts/package-release.sh`).
- GitHub Actions CI running backend tests and frontend lint/tests/build, plus a tag-driven
  release workflow that publishes versioned GHCR images and release archives.

### Security

- BCrypt password hashing and short-lived HS256 JWT access tokens with rotating,
  hashed refresh tokens stored in the database.
- Token revocation via `token_version` on password change, password reset and role change.
- Per-account and per-IP login lockout plus per-IP rate limiting on unauthenticated auth
  endpoints, returning HTTP `429` with `Retry-After`.
- Server-side role and ownership checks for requests, comments and attachments.
- CORS restricted to configured origins, Flyway-owned schema with Hibernate validation,
  and environment-based secrets with placeholder-only `.env.example`.

### Deployment

- Plain local `docker compose up` works without an `.env` file.
- Production `deploy/docker-compose.prod.yml` fails fast when required secrets are missing
  and terminates HTTPS through Caddy.
- Neon PostgreSQL and Render deployment support for hosted previews, in addition to the
  self-hosted production stack.
- Backup/restore scripts produce gzip dumps with SHA-256 checksums and retention pruning.

[1.0.0]: https://github.com/MahanteshPatil1214/Nexora/releases/tag/v1.0.0
