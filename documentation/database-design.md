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
    varchar employment_type
    date application_date
    varchar status
    text notes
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
```

GitHub renders this Mermaid block as a diagram automatically.

### Relationships

| Relationship | Type | Rule |
|---|---|---|
| `users` → `job_applications` | One-to-many | Each application belongs to exactly one user. A user can have zero or more applications. |
| `job_applications` → `application_status_history` | One-to-many | Each history entry belongs to exactly one application. An application has one or more entries (one is created on creation). |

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
| `job_source` | VARCHAR(30) | Yes | | | `LINKEDIN`, `NAUKRI`, `COMPANY_WEBSITE`, `REFERRAL`, `INDEED`, `OTHER` |
| `employment_type` | VARCHAR(20) | Yes | | | `FULL_TIME`, `PART_TIME`, `INTERNSHIP`, `CONTRACT` |
| `application_date` | DATE | Yes | | | Required unless status is `SAVED` (BR-03) |
| `status` | VARCHAR(20) | No | `'APPLIED'` | | See 3.4 |
| `notes` | TEXT | Yes | | | Up to 5,000 characters |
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

---

## 6. Flyway Migration Plan

Location: `trajectory-project/src/main/resources/db/migration/`

| File | Creates |
|---|---|
| `V1__create_users_table.sql` | `users` |
| `V2__create_job_applications_table.sql` | `job_applications` and its indexes |
| `V3__create_application_status_history_table.sql` | `application_status_history` and its index |

Rule: once a migration has run, never edit it. Make every change in a new file.

---

## 7. Planned for v1.1

Each item below will be a new migration.

| Change | Detail |
|---|---|
| New table `resumes` | `id`, `user_id` (FK), `display_name`, `original_filename`, `content_type`, `size_bytes`, `storage_path`, `uploaded_at` |
| New column `job_applications.resume_id` | Nullable FK → `resumes.id`, ON DELETE SET NULL |
| New table `interviews` | `id`, `application_id` (FK), `round_name`, `interview_type`, `scheduled_at`, `meeting_link`, `outcome`, `notes`, `created_at`, `updated_at` |
| New table `password_reset_tokens` | For forgot password (FR-AUTH-09) |

---

## Revision History

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 5 Nov 2026 | Sanika Bhatkar | Initial version |
