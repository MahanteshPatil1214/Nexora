# Nexora ER Diagram

The schema is created by Flyway (`backend/src/main/resources/db/migration/V1__init.sql`).
All tables use PostgreSQL identity primary keys and UTF-8 text.

```mermaid
erDiagram
    DEPARTMENTS ||--o{ USERS : "members belong to"
    DEPARTMENTS ||--o{ CATEGORIES : "groups"
    USERS ||--o{ REQUESTS : "creates (created_by)"
    USERS ||--o{ REQUESTS : "is assigned (assigned_to)"
    CATEGORIES ||--o{ REQUESTS : "classifies"
    REQUESTS ||--o{ COMMENTS : "has"
    USERS ||--o{ COMMENTS : "writes"
    REQUESTS ||--o{ ATTACHMENTS : "has"
    USERS ||--o{ ATTACHMENTS : "uploads"
    REQUESTS ||--o{ REQUEST_HISTORY : "records"
    USERS ||--o{ REQUEST_HISTORY : "changes"

    DEPARTMENTS {
        BIGINT id PK
        VARCHAR(100) name UK "NOT NULL"
    }

    USERS {
        BIGINT id PK
        VARCHAR(120) name "NOT NULL"
        VARCHAR(190) email UK "NOT NULL"
        VARCHAR(255) password_hash "NOT NULL, BCrypt"
        VARCHAR(20) role "REQUESTER | TECHNICIAN | ADMIN"
        BIGINT department_id FK "NULL -> departments.id"
        BIT(1) active "NOT NULL, default 1"
        DATETIME(6) created_at "NOT NULL"
    }

    CATEGORIES {
        BIGINT id PK
        VARCHAR(100) name UK "NOT NULL"
        BIGINT department_id FK "NOT NULL -> departments.id"
    }

    REQUESTS {
        BIGINT id PK
        VARCHAR(20) request_no UK "NOT NULL, e.g. NXR-1024"
        VARCHAR(150) title "NOT NULL"
        TEXT description "NOT NULL"
        VARCHAR(150) location "NOT NULL"
        BIGINT category_id FK "NOT NULL -> categories.id"
        VARCHAR(20) priority "LOW | MEDIUM | HIGH | CRITICAL"
        VARCHAR(20) status "OPEN | ASSIGNED | IN_PROGRESS | RESOLVED | CLOSED | REJECTED | CANCELLED | REOPENED"
        BIGINT created_by FK "NOT NULL -> users.id"
        BIGINT assigned_to FK "NULL -> users.id (technician)"
        TEXT resolution_notes "NULL"
        INT version "optimistic locking"
        DATETIME(6) created_at "NOT NULL"
        DATETIME(6) updated_at "NOT NULL"
        DATETIME(6) resolved_at "NULL"
        DATETIME(6) closed_at "NULL"
    }

    COMMENTS {
        BIGINT id PK
        BIGINT request_id FK "NOT NULL -> requests.id ON DELETE CASCADE"
        BIGINT user_id FK "NOT NULL -> users.id"
        TEXT message "NOT NULL"
        DATETIME(6) created_at "NOT NULL"
    }

    ATTACHMENTS {
        BIGINT id PK
        BIGINT request_id FK "NOT NULL -> requests.id ON DELETE CASCADE"
        VARCHAR(255) file_name "NOT NULL, original display name"
        VARCHAR(500) stored_path "NOT NULL, random name outside web root"
        VARCHAR(100) content_type "NOT NULL, image/jpeg or image/png"
        BIGINT size_bytes "NOT NULL, <= 5 MB"
        BIGINT uploaded_by FK "NOT NULL -> users.id"
        DATETIME(6) created_at "NOT NULL"
    }

    REQUEST_HISTORY {
        BIGINT id PK
        BIGINT request_id FK "NOT NULL -> requests.id ON DELETE CASCADE"
        BIGINT changed_by FK "NOT NULL -> users.id"
        VARCHAR(20) old_status "NULL for creation"
        VARCHAR(20) new_status "NOT NULL"
        TEXT note "reason / resolution notes / comment"
        DATETIME(6) changed_at "NOT NULL"
    }
```

## Indexes

| Table | Index |
| --- | --- |
| `requests` | `status`, `assigned_to`, `created_by`, `(category_id, location)` for recurring reports |
| `comments` | `request_id` |
| `attachments` | `request_id` |
| `request_history` | `request_id` |
| unique keys | `departments.name`, `users.email`, `categories.name`, `requests.request_no` |

## Notes

- Enums are stored as `VARCHAR(20)` strings so the database is readable and migrations are simple.
- `requests.version` supports optimistic locking on concurrent status updates.
- Deleting a request (not exposed via the API) cascades to comments, attachments and history.
- Uploaded file bytes are not stored in PostgreSQL: `attachments.stored_path` records the random
  file name under `UPLOAD_DIR`, which lives outside the web root.
