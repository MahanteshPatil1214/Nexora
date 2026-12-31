# Nexora Architecture

Nexora is a three-tier web application: a React single-page app, a stateless Spring Boot
REST API secured with JWT, and PostgreSQL for persistence. Uploaded photos are stored on a
filesystem volume, not in the database or the web root.

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        UI["React SPA<br/>React Router · Tailwind · Recharts"]
        AX["Axios client<br/>Bearer token interceptor"]
        LS[("localStorage<br/>token + user")]
        UI --> AX
        AX <-.-> LS
    end

    subgraph Edge["Frontend host"]
        NGINX["Nginx (Docker)<br/>static files + SPA fallback<br/>/api reverse proxy"]
        VITE["Vite dev server<br/>/api proxy in development"]
    end

    subgraph API["Spring Boot 4 API (stateless)"]
        SEC["Security filter chain<br/>CorsFilter · JwtAuthenticationFilter<br/>401/403 JSON handlers"]
        CTRL["Controllers<br/>Auth · Request · Comment · Attachment<br/>User · Department · Category · Report"]
        SVC["Services<br/>Auth · Request + Workflow · RequestAccess<br/>Comment · Attachment · FileStorage<br/>User · Department · Category · Report"]
        REPO["Spring Data JPA<br/>Repositories + Specifications"]
        FH["GlobalExceptionHandler<br/>consistent ApiError JSON"]
        CTRL --> SVC
        SVC --> REPO
        CTRL -. exceptions .-> FH
    end

    subgraph Data["Data tier"]
        POSTGRES[("PostgreSQL 17<br/>Flyway migrations")]
        FILES[("Upload volume<br/>UPLOAD_DIR (outside web root)")]
    end

    AX -- "HTTPS / JSON<br/>Authorization: Bearer JWT" --> NGINX
    AX -. "dev" .-> VITE
    NGINX --> SEC
    VITE --> SEC
    SEC --> CTRL
    REPO --> POSTGRES
    SVC --> FILES
```

## Request flow

1. The user signs in on the React login screen. `POST /api/auth/login` verifies the BCrypt
   hash and returns a signed JWT plus the user profile; the token is saved in
   `localStorage`.
2. Axios attaches `Authorization: Bearer <token>` to every API call. On a `401` the
   session is cleared and the user is sent back to `/login`.
3. `JwtAuthenticationFilter` validates the token, loads the user through
   `CustomUserDetailsService` and populates the `SecurityContext`.
4. `SecurityConfig` enforces coarse role rules (for example admin-only `/api/users`,
   `/api/departments`, `/api/reports`, admin-only writes to `/api/categories`).
5. Controllers delegate to services. `RequestAccess` enforces visibility and ownership:
   admins see everything, technicians only requests assigned to them, requesters only
   requests they created. The same visibility specification is applied to list queries,
   and comments/attachments reuse `checkCanView`.
6. `RequestWorkflow` is the single source of truth for allowed status transitions,
   required notes and which role/actor may perform each transition. History rows are
   written in the same transaction as the status change.
7. `GlobalExceptionHandler` converts validation, not-found, conflict, forbidden and
   oversized-upload errors into a stable JSON error format for the UI.

## Backend layering

| Layer | Responsibilities |
| --- | --- |
| `security` | JWT creation/parsing, stateless filter, user principal, JSON 401/403 handlers |
| `config` | Security filter chain, CORS allow-list, OpenAPI/Swagger definition |
| `controller` | Thin HTTP layer, request validation, current-user extraction |
| `service` | Business rules, workflow transitions, ownership checks, file storage, reporting |
| `repository` | Spring Data JPA interfaces, entity graphs, report aggregation queries |
| `entity` | Plain JPA entities and enums (no Lombok) |
| `dto` | Java records for request bodies and API responses, pagination envelope |
| `exception` | Typed exceptions mapped to HTTP statuses |

## Database migrations

Flyway owns the schema (`spring.jpa.hibernate.ddl-auto=validate`). On startup the backend
applies `V1__init.sql`, which creates departments, users, categories, requests, comments,
attachments and request_history with their foreign keys and indexes.

## File uploads

- Only JPG and PNG files up to 5 MB are accepted (`nexora.uploads.max-bytes`).
- The file signature (magic bytes) is checked, not just the client-supplied content type.
- Files are stored under `UPLOAD_DIR` with a random UUID-based name; the original name is
  kept only in the database for display.
- Download requires a valid token and permission to view the parent request, and is served
  inline with `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`.
- If saving the database row fails, the stored file is cleaned up.

## Deployment (Docker Compose)

| Service | Image / build | Port | Notes |
| --- | --- | --- | --- |
| `postgres` | `postgres:17-alpine` | internal 5432 | named volume `postgres_data`, healthcheck before API starts |
| `backend` | `backend/Dockerfile` (Maven build → JRE 21) | 8080 | runs as non-root user, Flyway migrates, uploads volume at `/app/uploads` |
| `frontend` | `frontend/Dockerfile` (Node build → Nginx) | 5173 → 80 | Nginx serves the SPA and reverse-proxies `/api` to `backend:8080` |

Secrets (`DB_PASSWORD`, `JWT_SECRET`) come from a local `.env`
file that is excluded from git; `.env.example` documents every variable.

## Security summary

- BCrypt password hashing; password hashes are never serialized.
- Short-lived JWT (default 60 minutes) with HS256 secret from the environment.
- Role checks at the HTTP layer plus ownership checks in services.
- Input validation with Bean Validation on every request body and query parameter.
- CORS restricted to configured frontend origins; Swagger UI can be disabled in production.
- Uploaded files are validated, renamed, stored outside the web root and only served after permission checks.
