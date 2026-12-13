# Trajectory – Database Design

| Item | Detail |
|---|---|
| Product | Trajectory |
| Document | Database Design |
| Version | 1.0 |
| Author | Sanika Bhatkar |
| Date | 5 November 2026 |
| Database | MySQL 8 (InnoDB, `utf8mb4`) |
| Related | `SRS.md` sections 6.1–6.4, 8, 9 |

---

## 1. Overview

Trajectory v1 uses three tables:

| Table | Purpose | SRS reference |
|---|---|---|
| `users` | Registered user accounts | 6.1 |
| `job_applications` | Job applications recorded by users | 6.2 |
| `application_status_history` | Automatic log of every status change | 6.3 |

The schema is created and changed only through Flyway migrations (NFR-08).

---

## 2. ER Diagram

```mermaid
erDiagram
  USERS ||--o{ JOB_APPLICATIONS : owns
  JOB_APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : records
  USERS ||--o{ STORED_FILES : owns
  STORED_FILES ||--|| STORED_FILE_DATA : "bytes in"
  USERS ||--o{ RESUMES : has
  RESUMES ||--|{ RESUME_VERSIONS : versions
  STORED_FILES ||--o| RESUME_VERSIONS : "file of"
  RESUME_VERSIONS |o--o{ JOB_APPLICATIONS : "sent with"
  USERS ||--o{ AUTOFILL_USAGE : "fills per day"
  USERS {
    bigint id PK
    varchar full_name
    varchar email UK
    varchar password_hash
    timestamp created_at
    timestamp updated_at
  }
  JOB_APPLICATIONS {
    bigint id PK
    bigint user_id FK
    varchar company_name
    varchar job_title
    mediumtext job_description
    varchar job_url
    varchar location
    varchar work_mode
    varchar job_source
    varchar job_source_other
    varchar employment_type
    date application_date
    varchar status
    text notes
    bigint resume_version_id FK
    timestamp created_at
    timestamp updated_at
  }
  APPLICATION_STATUS_HISTORY {
    bigint id PK
    bigint application_id FK
    varchar from_status
    varchar to_status
    varchar note
    timestamp changed_at
  }
  STORED_FILES {
    bigint id PK
    bigint user_id FK
    varchar original_filename
    varchar content_type
    int size_bytes
    timestamp uploaded_at
  }
  STORED_FILE_DATA {
    bigint file_id PK, FK
    mediumblob data
  }
  RESUMES {
    bigint id PK
    bigint user_id FK
    varchar name
    int last_version_number
    timestamp created_at
    timestamp updated_at
  }
  RESUME_VERSIONS {
    bigint id PK
    bigint resume_id FK
    int version_number
    bigint file_id FK, UK
    timestamp created_at
  }
  AUTOFILL_USAGE {
    bigint user_id PK, FK
    date usage_date PK
    int fill_count
  }
```

GitHub renders this Mermaid block as a diagram automatically.

### Relationships

| Relationship | Type | Rule |
|---|---|---|
| `users` → `job_applications` | One-to-many | Each application belongs to exactly one user. A user can have zero or more applications. |
| `job_applications` → `application_status_history` | One-to-many | Each history entry belongs to exactly one application. An application has one or more entries (one is created on creation). |
| `users` → `stored_files` | One-to-many | Every uploaded file belongs to one user. Generic, so v1.3 certificate PDFs reuse it. |
| `stored_files` → `stored_file_data` | One-to-one | The bytes live in a separate table, so listing files never loads them. |
| `users` → `resumes` | One-to-many | A user has 0–10 resumes (BR-10). |
| `resumes` → `resume_versions` | One-to-many | A resume has 1–10 versions (BR-10). |
| `resume_versions` → `stored_files` | One-to-one | Each version points to exactly one PDF. |
| `resume_versions` → `job_applications` | One-to-many (optional) | An application links to zero or one version; one version can be used for many applications. |
| `users` → `autofill_usage` | One-to-many | One row per user per day on which they auto-filled from a link (v1.4, BR-17). |

---

## 3. Table Definitions

### 3.1 `users`

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `id` | BIGINT | No | Auto-increment | PK | |
| `full_name` | VARCHAR(100) | No | | | |
| `email` | VARCHAR(255) | No | | UNIQUE | Stored in lowercase (BR-02) |
| `password_hash` | VARCHAR(255) | No | | | BCrypt hash, never plain text (FR-AUTH-03) |
| `created_at` | TIMESTAMP | No | CURRENT_TIMESTAMP | | |
| `updated_at` | TIMESTAMP | No | CURRENT_TIMESTAMP ON UPDATE | | |

### 3.2 `job_applications`

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `id` | BIGINT | No | Auto-increment | PK | |
| `user_id` | BIGINT | No | | FK → `users.id`, ON DELETE CASCADE | Owner |
| `company_name` | VARCHAR(150) | No | | | |
| `job_title` | VARCHAR(150) | No | | | |
| `job_description` | MEDIUMTEXT | Yes | | | Up to 20,000 characters (validated in the app) |
| `job_url` | VARCHAR(2048) | Yes | | | http/https only |
| `location` | VARCHAR(150) | Yes | | | |
| `work_mode` | VARCHAR(20) | Yes | | | `ONSITE`, `HYBRID`, `REMOTE` |
| `job_source` | VARCHAR(30) | Yes | | | `LINKEDIN`, `NAUKRI`, `INDEED`, `INTERNSHALA`, `GLASSDOOR`, `WELLFOUND`, `INSTAHYRE`, `FOUNDIT`, `CUTSHORT`, `COMPANY_WEBSITE`, `REFERRAL`, `RECRUITER`, `CAMPUS_PLACEMENT`, `JOB_FAIR`, `HACKATHON`, `WHATSAPP_GROUP`, `TELEGRAM_GROUP`, `X_TWITTER`, `COMMUNITY`, `OTHER` (the last 14 added in v1.3; no migration needed, the column is VARCHAR) |
| `job_source_other` | VARCHAR(100) | Yes | | | Where the job was found, typed by the user. Only kept when `job_source` is `OTHER` (BR-15). Added in V7. |
| `employment_type` | VARCHAR(20) | Yes | | | `FULL_TIME`, `PART_TIME`, `INTERNSHIP`, `CONTRACT` |
| `application_date` | DATE | Yes | | | Required unless status is `SAVED` (BR-03) |
| `status` | VARCHAR(20) | No | `'APPLIED'` | | See 3.4 |
| `notes` | TEXT | Yes | | | Up to 5,000 characters |
| `resume_version_id` | BIGINT | Yes | | FK → `resume_versions.id`, ON DELETE SET NULL | Exact resume version sent (BR-12). Required by the service when status is not `SAVED`. Added in V6. |
| `created_at` | TIMESTAMP | No | CURRENT_TIMESTAMP | | |
| `updated_at` | TIMESTAMP | No | CURRENT_TIMESTAMP ON UPDATE | | |

### 3.3 `application_status_history`

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `id` | BIGINT | No | Auto-increment | PK | |
| `application_id` | BIGINT | No | | FK → `job_applications.id`, ON DELETE CASCADE | BR-08 |
| `from_status` | VARCHAR(20) | Yes | | | NULL for the entry created with the application |
| `to_status` | VARCHAR(20) | No | | | |
| `note` | VARCHAR(500) | Yes | | | Optional note entered when changing status |
| `changed_at` | TIMESTAMP | No | CURRENT_TIMESTAMP | | |

History rows are insert-only. The application never updates or deletes them directly (BR-09).

### 3.4 Status values

`SAVED`, `APPLIED`, `IN_PROGRESS`, `INTERVIEW`, `OFFER_RECEIVED`, `HIRED`, `NOT_SELECTED`, `WITHDRAWN`

Allowed transitions are enforced in the service layer, not the database. See `SRS.md` section 9.2.

### 3.5 `stored_files` (v1.1)

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `id` | BIGINT | No | Auto-increment | PK | |
| `user_id` | BIGINT | No | | FK → `users.id`, ON DELETE CASCADE | Owner |
| `original_filename` | VARCHAR(255) | No | | | Name as uploaded |
| `content_type` | VARCHAR(100) | No | | | `application/pdf` in v1.1 |
| `size_bytes` | INT | No | | | At most 2,097,152 (BR-11) |
| `uploaded_at` | TIMESTAMP | No | CURRENT_TIMESTAMP | | |

Index: `idx_file_user (user_id)`.

### 3.6 `stored_file_data` (v1.1)

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `file_id` | BIGINT | No | | PK, FK → `stored_files.id`, ON DELETE CASCADE | |
| `data` | MEDIUMBLOB | No | | | The file itself |

### 3.7 `resumes` (v1.1)

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `id` | BIGINT | No | Auto-increment | PK | |
| `user_id` | BIGINT | No | | FK → `users.id`, ON DELETE CASCADE | Owner |
| `name` | VARCHAR(100) | No | | | e.g. "Tech Resume" |
| `last_version_number` | INT | No | 0 | | Highest version number ever given out. Only goes up, so a deleted version's number is never reused (BR-13). |
| `created_at` | TIMESTAMP | No | CURRENT_TIMESTAMP | | |
| `updated_at` | TIMESTAMP | No | CURRENT_TIMESTAMP ON UPDATE | | |

Index: `idx_resume_user (user_id)`.

### 3.8 `resume_versions` (v1.1)

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `id` | BIGINT | No | Auto-increment | PK | |
| `resume_id` | BIGINT | No | | FK → `resumes.id`, ON DELETE CASCADE | |
| `version_number` | INT | No | | UNIQUE (`resume_id`, `version_number`) | 1, 2, 3 … never reused (BR-13) |
| `file_id` | BIGINT | No | | UNIQUE, FK → `stored_files.id`, ON DELETE CASCADE | The PDF |
| `created_at` | TIMESTAMP | No | CURRENT_TIMESTAMP | | |

Deleting a version or resume: the service deletes the versions' `stored_files` rows; the foreign keys then remove the bytes and the version rows, and set `job_applications.resume_version_id` to NULL.

### 3.9 `autofill_usage` (v1.4)

Counts how many times each user auto-filled from a link on each day (BR-17). Pasted text isn't counted.

| Column | Type | Null | Default | Constraints | Notes |
|---|---|---|---|---|---|
| `user_id` | BIGINT | No | | PK (with `usage_date`), FK → `users.id`, ON DELETE CASCADE | |
| `usage_date` | DATE | No | | PK (with `user_id`) | "Today" in `app.timezone` (BR-04's clock) |
| `fill_count` | INT | No | 0 | | Link attempts that day, at most 10 |

The service adds one with a single statement (`INSERT … ON DUPLICATE KEY UPDATE fill_count = fill_count + 1`, which MySQL and TiDB both support), so two requests at the same moment can't both slip past the limit. Old rows are small and harmless; they can be cleaned up later.

---

## 4. Indexes

| Table | Index | Columns | Supports |
|---|---|---|---|
| `users` | `uk_users_email` | `email` (unique) | Login, duplicate email check |
| `job_applications` | `idx_app_user_status` | `user_id`, `status` | Status filter, dashboard counts |
| `job_applications` | `idx_app_user_updated` | `user_id`, `updated_at` | Recently updated list, default sort |
| `job_applications` | `idx_app_user_date` | `user_id`, `application_date` | Sort by application date |
| `application_status_history` | `idx_hist_app_changed` | `application_id`, `changed_at` | Timeline on the details page |

Search by company or job title uses `LIKE '%term%'`, which can't use an index. That's acceptable at v1 scale, since every query is already narrowed to one user's rows by `user_id`.

---

## 5. Design Decisions

| # | Decision | Reason |
|---|---|---|
| 1 | Status history lives in its own table | An application has many status changes over time. A single column can hold only the current one. |
| 2 | Enums stored as VARCHAR, not MySQL `ENUM` or integers | Mapped with `@Enumerated(EnumType.STRING)`. Adding a status needs only a Java change, and reordering the enum can't corrupt data, which it would with ordinal integers. |
| 3 | Table named `job_applications` | "Application" is too generic in a Spring project and clashes with the main `Application` class. |
| 4 | `job_description` uses MEDIUMTEXT | `TEXT` holds about 65 KB. 20,000 characters in `utf8mb4` can need up to 80 KB. |
| 5 | ON DELETE CASCADE on both foreign keys | Deleting an application removes its history (BR-08). Deleting a user removes all of their data. |
| 6 | Transition rules enforced in Java, not the database | The rules are business logic. Keeping them in the service layer makes them easy to unit test (NFR-12). |
| 7 | BIGINT IDs | Standard for JPA `Long` IDs, with no practical upper limit. |
| 8 | Timestamps set by the database | Consistent times, whatever the client's time zone or clock. |
| 9 | Files stored in the database, not on disk | The free hosting platform (Render) has no permanent disk, so files saved there would be lost when the server sleeps. Resume PDFs are small (about 100–300 KB). |
| 10 | Generic `stored_files` table | Resumes use it in v1.1; certificate PDFs (v1.3) reuse it without a new storage design. |
| 11 | File bytes in a separate `stored_file_data` table | Listing resumes and versions reads only small rows; the PDF is read only when previewed or downloaded. |
| 12 | Applications link to a version, not a resume | An application must show exactly what was sent, even after newer versions are uploaded. |
| 13 | ON DELETE SET NULL for `job_applications.resume_version_id` | Deleting a resume never deletes applications (BR-14). |
| 14 | Daily auto-fill counts in their own table, keyed by user and date | The limit must survive server restarts (Render restarts the backend when it sleeps), so it can't live in memory. One small row per user per day; no row means zero. |

---

## 6. Flyway Migration Plan

Location: `trajectory-project/src/main/resources/db/migration/`

| File | Creates |
|---|---|
| `V1__create_users_table.sql` | `users` |
| `V2__create_job_applications_table.sql` | `job_applications` and its indexes |
| `V3__create_application_status_history_table.sql` | `application_status_history` and its index |
| `V4__create_stored_files_tables.sql` | `stored_files` and `stored_file_data` |
| `V5__create_resumes_tables.sql` | `resumes` and `resume_versions` |
| `V6__add_resume_version_to_job_applications.sql` | `job_applications.resume_version_id` and its foreign key |
| `V7__add_job_source_other_to_job_applications.sql` | `job_applications.job_source_other` (v1.3) |
| `V8__create_autofill_usage_table.sql` | `autofill_usage` (v1.4) |

Rule: once a migration has run, never edit it. Make every change in a new file.

---

## 7. Planned for later

Each item below will be a new migration.

| Change | Detail |
|---|---|
| New table `interviews` | `id`, `application_id` (FK), `round_name`, `interview_type`, `scheduled_at`, `meeting_link`, `outcome`, `notes`, `created_at`, `updated_at` |
| New table `password_reset_tokens` | For forgot password (FR-AUTH-09) |

---

## Revision History

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 5 Nov 2026 | Sanika Bhatkar | Initial version |
| 1.1 | 1 Dec 2026 | Sanika Bhatkar | Stored files, resumes and versions (3.5–3.8), `job_applications.resume_version_id`, migrations V4–V6, decisions 9–13 |
| 1.1.1 | 7 Dec 2026 | Sanika Bhatkar | `resumes.last_version_number`, so version numbers are never reused (BR-13) |
| 1.2 | 13 Dec 2026 | Sanika Bhatkar | v1.3: `job_applications.job_source_other` (V7), new `job_source` values |
| 1.3 | 13 Dec 2026 | Sanika Bhatkar | v1.4: `autofill_usage` (3.9, V8), decision 14 |
