# Nexora

Nexora is a full-stack request management platform for organisations. Staff report
issues with photos, administrators assign them to technicians, and everyone tracks
progress through a controlled workflow from **OPEN** to **CLOSED**.

- **Backend:** Java 21, Spring Boot 4.2, Spring Security + JWT, Spring Data JPA, Flyway, PostgreSQL 17
- **Frontend:** React 19, Vite 8, Tailwind CSS 4, React Router, Axios, Recharts
- **Docs / deployment:** OpenAPI (Swagger UI), Docker, Docker Compose

---

## Features

| Role | What they can do |
| --- | --- |
| **Student** (`REQUESTER`) | Register, get a personal dashboard, submit requests with a JPG/PNG photo, track only their own requests, comment, cancel an open request, confirm a fix (close) or reopen a resolved request |
| **Technician** (`TECHNICIAN`) | Get a technician dashboard with active work counts, see only requests assigned to them, start work, mark work resolved with notes, comment and view photos |
| **College Admin** (`ADMIN`) | Get an institute-wide dashboard with charts, see every request, assign/reassign technicians, change priority, reject open requests, manage users and roles, departments, categories, technician workload and recurring-issue reports |

Each role has its own sign-in portal: `/login` lets you choose **Student**, **Technician**
or **College Admin**, and `/login/student`, `/login/technician` and `/login/admin` open the
matching form. Only students can self-register; technician and admin accounts are created
by a college admin changing a user's role. The API rejects a sign-in when the account's
role does not match the requested portal.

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

The compose file includes development defaults so it works with a single command. For a
shared or production deployment, copy `.env.example` to `.env` and replace the `change-me`
values (`JWT_SECRET` must be at least 32 bytes). `.env` overrides the defaults automatically.

### Create the first admin

1. Register the first account in the UI, then promote it to admin (there is no public
   admin sign-up by design):

   ```bash
   docker compose exec postgres psql -U nexora -d nexora \
     -c "UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';"
   ```

   Sign out and back in, then create departments and categories under
   **Departments** and **Categories**.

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
CREATE USER nexora WITH PASSWORD 'change-me';
CREATE DATABASE nexora OWNER nexora;
```

### 2. Backend

Set the environment variables (see `backend/.env.example` for the full list):

**PowerShell**

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/nexora"
$env:DB_USER = "nexora"
$env:DB_PASSWORD = "change-me"
$env:JWT_SECRET = "change-me"
```

**Bash / zsh**

```bash
export DB_URL="jdbc:postgresql://localhost:5432/nexora"
export DB_USER="nexora"
export DB_PASSWORD="change-me"
export JWT_SECRET="change-me"
```

Run the API:

```bash
mvn -f backend/pom.xml spring-boot:run
```

Or run `NexoraApplication` from your IDE with the same environment variables.
The API starts on <http://localhost:8080>, Flyway creates/validates the schema, and
Swagger UI is at <http://localhost:8080/swagger-ui.html>.

Create the first admin directly in PostgreSQL:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';
```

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
| `DB_USER` | *(required)* | Database user |
| `DB_PASSWORD` | *(required)* | Database password |
| `JWT_SECRET` | *(required)* | HS256 signing secret, at least 32 bytes |
| `JWT_EXPIRATION_MINUTES` | `60` | Token lifetime in minutes |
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
| Auth | `POST /auth/register`, `POST /auth/login` (optional `role` must match the account), `GET /auth/me` |
| Dashboard | `GET /dashboard` (role-scoped counts and recent requests) |
| Requests | `POST /requests`, `GET /requests?status=&priority=&q=&page=&size=`, `GET /requests/{id}`, `PATCH /requests/{id}/assign`, `PATCH /requests/{id}/priority`, `PATCH /requests/{id}/status`, `GET /requests/{id}/history` |
| Comments | `GET /requests/{id}/comments`, `POST /requests/{id}/comments` |
| Attachments | `POST /requests/{id}/attachments`, `GET /requests/{id}/attachments`, `GET /attachments/{id}` |
| Admin — users | `GET /users?role=`, `PATCH /users/{id}/role` |
| Admin — reference data | `GET/POST/PUT /departments`, `GET/POST/PUT /categories` |
| Admin — reports | `GET /reports/summary`, `GET /reports/workload`, `GET /reports/recurring?minCount=` |

`GET /api/dashboard` returns the signed-in user's role, counts by status and five recent
requests. Students see counts for their own requests, technicians see counts for requests
assigned to them, and college admins see organisation-wide counts.

Lists for requesters and technicians are automatically limited to their own or
assigned requests. Error responses use a consistent JSON shape:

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
  -d '{"email":"student@example.com","password":"test-student-pass"}'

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
2. Sign in as admin, promote another account to technician, create a department and
   category if needed, then assign the request to the technician.
3. As the technician, start work, add a comment, and mark the request resolved with notes.
4. As the requester, open the request, review the timeline/photo, and confirm the fix to close it.
5. As admin, check the dashboard cards, category chart, technician workload and recurring
   issues report.
