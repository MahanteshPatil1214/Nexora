# Nexora

Nexora is a full-stack request management platform for organisations. Staff report
issues with photos, administrators assign them to technicians, and everyone tracks
progress through a controlled workflow from **OPEN** to **CLOSED**.

- **Backend:** Java 21, Spring Boot 4.2, Spring Security + JWT, Spring Data JPA, Flyway, PostgreSQL 17
- **Frontend:** React 19, Vite 8, Material UI (MUI) 9 with a custom theme, Emotion, IBM Plex fonts, React Router, Axios, Recharts
- **Docs / deployment:** OpenAPI (Swagger UI), Docker, Docker Compose

---

## Features

| Role | What they can do |
| --- | --- |
| **Student** (`REQUESTER`) | Register, get a personal dashboard, submit requests with a JPG/PNG photo (with a warning when a similar active request exists for the same category and location), track only their own requests, comment, cancel an open request, confirm a fix (close) or reopen a resolved request, change their password from Profile |
| **Technician** (`TECHNICIAN`) | Get a technician dashboard with active work counts, see only requests assigned to them, start work, mark work resolved with notes, comment and view photos, change their password from Profile |
| **College Admin** (`ADMIN`) | Get an institute-wide dashboard with charts, see every request, assign/reassign technicians, change priority, reject open requests, manage users and roles, create technician logins and reset technician passwords, manage departments and categories, view technician workload and recurring-issue reports, change their own password from Profile |

Each role has its own sign-in portal: `/login` lets you choose **Student**, **Technician**
or **College Admin**, and `/login/student`, `/login/technician` and `/login/admin` open the
matching form. Students self-register, the College Admin account is seeded from
`ADMIN_EMAIL`/`ADMIN_PASSWORD`, and the admin creates technician logins from the Users page
with an email and password. The API rejects a sign-in when the account's role does not
match the requested portal.

Every role lands on `/dashboard` after sign-in and sees a dashboard scoped to what that
role is allowed to access. Navigating to another role's screens (for example a student
opening `/users` or a technician opening `/reports`) redirects back to their dashboard,
and the API independently enforces the same role and ownership rules.

Security and data rules are enforced on the server: BCrypt password hashing, stateless
JWT authentication, role and ownership checks on every request (including comments and
attachments), JPG/PNG content validation with a 5 MB limit, random stored file names
outside the web root, and CORS restricted to the configured frontend origin.

### Request workflow

```
OPEN ──► ASSIGNED ──► IN_PROGRESS ──► RESOLVED ──► CLOSED
 │           ▲                            │
 │           │                            ▼
 ├──► REOPENED ─────────────────────► REOPENED
 ├──► CANCELLED (requester)
 └──► REJECTED (admin, reason required)
```

- Only **admin** can assign/reassign (from `OPEN` or `REOPENED`) or change priority.
- Only the **assigned technician** can move `ASSIGNED → IN_PROGRESS` and `IN_PROGRESS → RESOLVED` (resolution notes required).
- Only the **request owner** can cancel an `OPEN` request, or move `RESOLVED → CLOSED` / `RESOLVED → REOPENED` (reopen reason required).
- Only **admin** can reject an `OPEN` request (reason required).
- Every transition is recorded in the request history timeline; invalid transitions are rejected by the backend.

---

## Project structure

```
Nexora/
├── backend/                  Spring Boot API
│   ├── src/main/java/com/nexora/
│   │   ├── config/           Security (JWT + CORS), OpenAPI
│   │   ├── controller/       REST endpoints
│   │   ├── dto/              Request/response records
│   │   ├── entity/           JPA entities and enums
│   │   ├── exception/        Global error handling
│   │   ├── repository/       Spring Data repositories
│   │   ├── security/         JWT filter, principal, entry points
│   │   └── service/          Business logic, workflow, file storage
│   ├── src/main/resources/
│   │   ├── db/migration/     Flyway SQL migrations
│   │   ├── application.properties
│   │   └── application-prod.properties
│   ├── src/test/             Unit, controller and security tests
│   ├── Dockerfile
│   └── .env.example
├── frontend/                 React + Vite SPA
│   ├── src/
│   │   ├── api/              Axios client and endpoint helpers
│   │   ├── components/       Layout, badges, timeline, actions, state views
│   │   ├── context/          AuthContext (login/logout/session)
│   │   ├── pages/            Screens for all three roles
│   │   └── utils/            Date/label formatting
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env.example
├── docs/
│   ├── diagrams/             ER and architecture diagrams
│   └── screenshots/          UI screenshots
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Quick start with Docker Compose

**Prerequisite:** Docker Desktop (or Docker Engine with Compose v2) is running.

From the repository root, run:

```bash
docker compose up
```

Compose builds the backend and frontend images on every start (so code changes are picked
up automatically) and starts PostgreSQL, the API and the web app. The first build takes a
few minutes; later builds reuse cached layers and are fast.

Open the app:

- Frontend: <http://localhost:5173>
- API: <http://localhost:8080/api>
- Swagger UI: <http://localhost:8080/swagger-ui.html>

PostgreSQL data is stored in the `postgres_data` volume and uploaded images in the
`uploads` volume. Flyway runs the schema migrations automatically on backend startup.

The compose file works with a single command and no `.env` for local development. In that
mode PostgreSQL uses trust auth inside the private Compose network, the backend creates an
ephemeral JWT signing key on each start, and if `ADMIN_PASSWORD` is unset it creates the
admin account with a generated password printed once in the backend logs.

For a shared or production deployment, copy `.env.example` to `.env` and set
`DB_PASSWORD`, `POSTGRES_HOST_AUTH_METHOD=scram-sha-256`, a long random `JWT_SECRET` (at
least 32 bytes, for example from `openssl rand -base64 48`), and `ADMIN_PASSWORD`. `.env`
overrides the local defaults automatically.

### College admin login

The College Admin account is created automatically on backend startup. Locally,
`ADMIN_EMAIL` defaults to `admin@nexora.local`. If `ADMIN_PASSWORD` is not set, the
backend generates a password on first start and prints it in the backend logs:

```bash
docker compose logs backend | grep "generated password"
```

On PowerShell, use `docker compose logs backend | Select-String "generated password"`.

Sign in with that email and password at <http://localhost:5173/login/admin>. For any shared
or production deployment, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (and optionally
`ADMIN_NAME`) in `.env` before starting; the startup seeder creates the account or updates
its password/role to match the environment.

Once signed in as admin:

1. Create departments and categories under **Departments** and **Categories**.
2. Open **Users** and use **+ Create technician** to set a technician's name, email and
   password (and optional department). The technician signs in with those credentials at
   <http://localhost:5173/login/technician>.

---

## Local development setup

### Prerequisites

- JDK 21+
- Maven 3.9+
- Node.js 22 LTS+ and npm
- PostgreSQL 16+

### 1. Database

Connect with `psql` as a PostgreSQL superuser and create the database and user:

```sql
CREATE USER nexora WITH PASSWORD '<local-db-password>';
CREATE DATABASE nexora OWNER nexora;
```

### 2. Backend

Set the environment variables (see `backend/.env.example` for the full list):

**PowerShell**

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/nexora"
$env:DB_USER = "nexora"
$env:DB_PASSWORD = "<local-db-password>"
$env:JWT_SECRET = "<random-secret-at-least-32-bytes>"
$env:ADMIN_EMAIL = "admin@nexora.local"
$env:ADMIN_PASSWORD = "<local-admin-password>"
```

**Bash / zsh**

```bash
export DB_URL="jdbc:postgresql://localhost:5432/nexora"
export DB_USER="nexora"
export DB_PASSWORD="<local-db-password>"
export JWT_SECRET="<random-secret-at-least-32-bytes>"
export ADMIN_EMAIL="admin@nexora.local"
export ADMIN_PASSWORD="<local-admin-password>"
```

Run the API:

```bash
mvn -f backend/pom.xml spring-boot:run
```

Or run `NexoraApplication` from your IDE with the same environment variables.
The API starts on <http://localhost:8080>, Flyway creates/validates the schema, and
Swagger UI is at <http://localhost:8080/swagger-ui.html>.

The college admin account is seeded from `ADMIN_EMAIL` and `ADMIN_PASSWORD` when the API
starts; if `ADMIN_PASSWORD` is blank, a generated password is printed in the backend logs
on first start. Sign in with those credentials at <http://localhost:5173/login/admin>, then create
technician logins from **Users → Create technician**.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` requests to `http://localhost:8080`.

To call a different API origin, create `frontend/.env` with `VITE_API_URL=https://api.example.com/api`
and add that frontend origin to `CORS_ALLOWED_ORIGINS` on the backend.

---

## Environment variables

### Backend

| Variable | Default | Purpose |
| --- | --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/nexora` | JDBC URL of the PostgreSQL database |
| `DB_USER` | `nexora` | Database user (compose default) |
| `DB_PASSWORD` | *(blank locally)* | Database password; set with `POSTGRES_HOST_AUTH_METHOD=scram-sha-256` for shared/prod |
| `POSTGRES_HOST_AUTH_METHOD` | `trust` (compose) | PostgreSQL auth method inside Compose; use `scram-sha-256` when a password is set |
| `JWT_SECRET` | *(blank locally)* | HS256 signing secret, at least 32 bytes; blank generates an ephemeral random key |
| `JWT_EXPIRATION_MINUTES` | `60` | Token lifetime in minutes |
| `ADMIN_NAME` | `College Admin` | Display name for the seeded college admin |
| `ADMIN_EMAIL` | `admin@nexora.local` | Email for the seeded college admin login (compose default) |
| `ADMIN_PASSWORD` | *(blank locally)* | Password (8-72 chars) for the seeded college admin; blank generates one on first start and logs it |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated browser origins allowed to call the API |
| `UPLOAD_DIR` | `uploads` | Directory where uploaded images are stored (outside the web root) |
| `UPLOAD_MAX_BYTES` | `5242880` | Maximum upload size (5 MB) |
| `SERVER_PORT` | `8080` | HTTP port |
| `SWAGGER_ENABLED` | `true` | Enable/disable OpenAPI docs and Swagger UI |
| `DB_POOL_SIZE` | `10` | Max HikariCP connections (production profile) |

### Frontend

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Base URL for API calls (use `/api` with the Vite proxy or nginx proxy) |

Never commit real secrets. `.env` files are ignored by git.

---

## REST API

Base path: `/api`. All endpoints except `/auth/register` and `/auth/login` require
`Authorization: Bearer <token>`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login` (optional `role` must match the account), `GET /auth/me`, `POST /auth/change-password` |
| Dashboard | `GET /dashboard` (role-scoped counts and recent requests) |
| Requests | `POST /requests`, `GET /requests?status=&priority=&q=&page=&size=`, `GET /requests/duplicates?categoryId=&location=`, `GET /requests/{id}`, `PATCH /requests/{id}/assign`, `PATCH /requests/{id}/priority`, `PATCH /requests/{id}/status`, `GET /requests/{id}/history` |
| Comments | `GET /requests/{id}/comments`, `POST /requests/{id}/comments` |
| Attachments | `POST /requests/{id}/attachments`, `GET /requests/{id}/attachments`, `GET /attachments/{id}` |
| Admin - users | `GET /users?role=`, `POST /users` (create technician/admin login), `PATCH /users/{id}/role`, `POST /users/{id}/reset-password` (technician accounts only) |
| Admin — reference data | `GET/POST/PUT /departments`, `GET/POST/PUT /categories` |
| Admin — reports | `GET /reports/summary`, `GET /reports/workload`, `GET /reports/recurring?minCount=` |

`GET /api/dashboard` returns the signed-in user's role, counts by status and five recent
requests. Students see counts for their own requests, technicians see counts for requests
assigned to them, and college admins see organisation-wide counts.

Lists for requesters and technicians are automatically limited to their own or
assigned requests. Students can call `GET /api/requests/duplicates` while filling the new
request form to see a minimal warning list (request number, title, status and location)
when active requests already exist for the chosen category and matching location.

Signed-in users can change their own password with `POST /api/auth/change-password` by
supplying `currentPassword` and `newPassword`. Admins can set a new password for a
technician from **Users → Reset password** (`POST /api/users/{id}/reset-password`).

Error responses use a consistent JSON shape:

```json
{
  "timestamp": "2026-01-01T10:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/requests",
  "fieldErrors": { "title": "Title is required" }
}
```

Interactive API documentation: <http://localhost:8080/swagger-ui.html>

### Example: projector request

```bash
# 1. Login
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"<student-password>"}'

# 2. Create a request with the returned token
curl -X POST http://localhost:8080/api/requests \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Projector not working in Lab 2","description":"No display after power on","categoryId":1,"location":"Computer Lab 2","priority":"HIGH"}'

# 3. Upload a photo (JPG/PNG, max 5 MB)
curl -X POST http://localhost:8080/api/requests/1/attachments \
  -H "Authorization: Bearer <TOKEN>" \
  -F "file=@projector.jpg"
```

---

## Testing

Backend tests use JUnit 5, Mockito and MockMvc (no database required):

```bash
mvn -f backend/pom.xml test
```

Coverage includes authentication, JWT handling, every allowed and blocked workflow
transition, role restrictions on admin endpoints, ownership checks (requests,
comments, attachments), file upload validation and report aggregations.

Build the frontend:

```bash
cd frontend
npm run build
```

---

## Documentation

- [ER diagram](docs/diagrams/er-diagram.md)
- [Architecture diagram](docs/diagrams/architecture.md)
- [Screenshots](docs/screenshots/README.md)
- Swagger UI: `/swagger-ui.html` when the backend is running

---

## Manual test script (projector example)

1. Register as a requester, submit "Projector not working in Lab 2" with a photo.
2. Sign in as admin, create a technician login under **Users** (and a department/category
   if needed), then assign the request to the technician.
3. As the technician, start work, add a comment, and mark the request resolved with notes.
4. As the requester, open the request, review the timeline/photo, and confirm the fix to close it.
5. As admin, check the dashboard cards, category chart, technician workload and recurring
   issues report.
