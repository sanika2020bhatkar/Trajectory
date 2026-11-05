# Trajectory – Software Requirements Specification

| Item | Detail |
|---|---|
| Product | Trajectory |
| Repository | `trajectory-app` |
| Document | Software Requirements Specification (SRS) |
| Version | 1.0 (Draft) |
| Author | Sanika Bhatkar |
| Date | 5 November 2026 |
| Status | For review |

---

## 1. Introduction

### 1.1 Purpose
This document defines the requirements for Trajectory v1, a web application that lets job seekers record, organize and monitor their job applications through the recruitment process. It is the reference for design, development and testing.

### 1.2 Product summary
Trajectory records what happens during recruitment. It does not control the process. Users find and apply for jobs on their own, then log each application in Trajectory and update its status as they hear back from the company.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Application | A single job the user has saved or applied for |
| Status | The current stage of an application in the pipeline |
| Terminal status | A final outcome: Hired, Not Selected or Withdrawn |
| Activity history | The automatic, timestamped log of an application's status changes |
| JWT | JSON Web Token, a signed token used to authenticate API requests |

---

## 2. Problem Statement
Active job seekers often apply to dozens of positions across LinkedIn, Naukri, company career pages and referrals. They usually track these in spreadsheets, notes or memory, which leads to:

- Losing track of where and when they applied
- Forgetting which role an interview is for
- Losing job descriptions when postings expire
- No clear view of how their job search is going overall

Trajectory gives them one place for every application, its current status and its full history.

---

## 3. Objectives

1. Let a user record every job application with its key details in under a minute.
2. Show the current status of every application at a glance.
3. Keep an accurate, automatic history of every status change.
4. Give a dashboard summary of job-search progress.
5. Keep each user's data private and accessible only to them.

---

## 4. Scope

### 4.1 In scope: v1.0 (resume-ready release)
- User registration, login, logout and profile
- Job application CRUD (create, view, edit, delete)
- Status tracking with enforced transition rules
- Automatic activity history
- Search, filter, sort and pagination
- Dashboard with summary counts and status distribution chart
- Deployed, publicly accessible demo

### 4.2 Planned: v1.1+ (post-launch)
- Resume upload and versioning (PDF/DOCX)
- Interview round tracking
- Scheduled "No Response" flag for stale applications
- Forgot password via email
- Refresh tokens with HttpOnly cookies
- CSV export
- Monthly statistics chart and upcoming interviews widget
- CI/CD pipeline

### 4.3 Out of scope
Trajectory will not:
- Search for, recommend or scrape job listings
- Submit applications on the user's behalf
- Generate or analyze resumes
- Act as a recruitment portal or support recruiter/employer accounts

---

## 5. Users

| User type | Description |
|---|---|
| Registered user | A job seeker who manages their own applications. All users have the same role. |
| Visitor | An unauthenticated person who can only access the landing, register and login pages |

v1 has no administrator role.

---

## 6. Functional Requirements

Priority: **M** = Must (v1.0), **S** = Should (v1.0 if time allows), **L** = Later (v1.1+).

### 6.1 Authentication and profile

| ID | Requirement | Priority |
|---|---|---|
| FR-AUTH-01 | The system shall allow a visitor to register with full name, email and password. | M |
| FR-AUTH-02 | The system shall reject registration if the email is already registered. | M |
| FR-AUTH-03 | The system shall store passwords only as BCrypt hashes. | M |
| FR-AUTH-04 | The system shall authenticate users with email and password and issue a signed JWT on success. | M |
| FR-AUTH-05 | The system shall require a valid JWT for all endpoints except register, login and health check. | M |
| FR-AUTH-06 | The system shall allow a user to log out (client discards the token). | M |
| FR-AUTH-07 | The system shall allow a user to view and edit their profile (full name). | M |
| FR-AUTH-08 | The system shall allow a user to change their password after confirming the current one. | S |
| FR-AUTH-09 | The system shall allow a user to reset a forgotten password via email. | L |

### 6.2 Job application management

| ID | Requirement | Priority |
|---|---|---|
| FR-APP-01 | The system shall allow a user to create an application with the fields listed in 6.2.1. | M |
| FR-APP-02 | The system shall allow a user to view a list of only their own applications. | M |
| FR-APP-03 | The system shall allow a user to view full details of one of their applications. | M |
| FR-APP-04 | The system shall allow a user to edit any non-status field of their application. | M |
| FR-APP-05 | The system shall allow a user to delete their application after confirmation. | M |
| FR-APP-06 | The system shall allow searching applications by company name or job title (partial, case-insensitive). | M |
| FR-APP-07 | The system shall allow filtering applications by status. | M |
| FR-APP-08 | The system shall allow sorting applications by application date or last updated date. | M |
| FR-APP-09 | The system shall paginate application lists (default 10 per page). | M |
| FR-APP-10 | The system shall let the user open the original job posting URL in a new tab. | M |
| FR-APP-11 | The system shall warn the user when they create a possible duplicate application (see BR-06). | S |

#### 6.2.1 Application fields

| Field | Type | Required | Constraints |
|---|---|---|---|
| Company name | Text | Yes | 1–150 characters |
| Job title | Text | Yes | 1–150 characters |
| Job description | Long text | No | Up to 20,000 characters |
| Job posting URL | URL | No | Valid http/https URL |
| Location | Text | No | Up to 150 characters |
| Work mode | Enum | No | Onsite, Hybrid, Remote |
| Job source | Enum | No | LinkedIn, Naukri, Company Website, Referral, Indeed, Other |
| Employment type | Enum | No | Full-time, Part-time, Internship, Contract |
| Application date | Date | Conditional | See BR-03; cannot be in the future |
| Status | Enum | Yes | Defaults to Applied; see section 9 |
| Notes | Long text | No | Up to 5,000 characters |
| Created at / Updated at | Timestamp | System | Set automatically |

### 6.3 Status tracking and history

| ID | Requirement | Priority |
|---|---|---|
| FR-STS-01 | The system shall allow a user to change an application's status through a dedicated action, separate from editing other fields. | M |
| FR-STS-02 | The system shall allow only the status transitions defined in section 9.2 and reject all others with a clear error. | M |
| FR-STS-03 | The system shall automatically record an activity history entry (previous status, new status, timestamp, optional note) on every status change. | M |
| FR-STS-04 | The system shall record a history entry when an application is created. | M |
| FR-STS-05 | The system shall display an application's activity history in chronological order on its details page. | M |
| FR-STS-06 | The system shall not allow users to edit or delete history entries. | M |
| FR-STS-07 | The system shall flag non-terminal applications with no update for 14 days as "No Response" (a flag, not a status). | L |

### 6.4 Dashboard

| ID | Requirement | Priority |
|---|---|---|
| FR-DSH-01 | The system shall show the logged-in user a dashboard as the landing page after login. | M |
| FR-DSH-02 | The dashboard shall show counts for: total applications, active (non-terminal), interviews, offers (Offer Received + Hired), and closed (Not Selected + Withdrawn). | M |
| FR-DSH-03 | The dashboard shall show a status distribution chart. | M |
| FR-DSH-04 | The dashboard shall show the 5 most recently updated applications. | M |
| FR-DSH-05 | The dashboard shall show an empty state with an "Add your first application" prompt for new users. | M |
| FR-DSH-06 | The dashboard shall show applications per month for the last 6 months. | L |

### 6.5 Appearance

| ID | Requirement | Priority |
|---|---|---|
| FR-UI-01 | The system shall offer Light, Dark and System themes. System follows the device's setting and is the default. | S |
| FR-UI-02 | The system shall let the user switch theme from a toggle in the top bar and from the Appearance setting on the Profile page. | S |
| FR-UI-03 | The system shall remember the chosen theme in the browser (localStorage). No backend change is needed. | S |

### 6.6 Later modules (v1.1+, summary only)

| ID | Requirement | Priority |
|---|---|---|
| FR-RES-01 | Upload, name, list, download and delete resume versions (PDF/DOCX, max 5 MB); link one to an application. | L |
| FR-INT-01 | Add, edit and delete interview rounds per application (round name, date/time, type, meeting link, notes, outcome). | L |
| FR-EXP-01 | Export the user's applications to CSV. | L |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Security | Every data request shall check that the resource belongs to the authenticated user. Accessing another user's resource returns 404, not 403, so the system doesn't reveal that it exists. |
| NFR-02 | Security | JWTs shall expire after 60 minutes and contain only the user ID and email, never passwords or personal data. |
| NFR-03 | Security | Secrets (DB password, JWT signing key) shall come from environment variables, never from source code. |
| NFR-04 | Security | The API shall allow cross-origin requests only from the configured frontend origin. |
| NFR-05 | Validation | All input shall be validated on the backend (Bean Validation). Frontend validation is for user experience only. |
| NFR-06 | Error handling | All errors shall return a consistent JSON structure: timestamp, status, error, code (machine-readable error code), message, path, field errors (if any). See `api-design.md` section 2.4. |
| NFR-07 | Performance | List and dashboard API responses shall return within 500 ms for a user with 1,000 applications. |
| NFR-08 | Data integrity | The database schema shall be managed only through Flyway migrations. Hibernate `ddl-auto` shall be `validate`. |
| NFR-09 | Data integrity | A status change and its history entry shall be saved in a single transaction. |
| NFR-10 | Usability | The UI shall be responsive from 360 px (mobile) to 1440 px+ (desktop). |
| NFR-11 | Maintainability | The backend shall use a layered architecture (controller → service → repository) with feature-based packages and DTOs; entities shall never be returned directly from controllers. |
| NFR-12 | Testability | Service-layer business rules (status transitions, ownership, duplicate detection) shall have unit tests. |
| NFR-13 | Documentation | REST endpoints shall be documented with OpenAPI (Swagger UI). |
| NFR-14 | Deployment | The application shall run with Docker Compose locally and be deployed to a public URL. |

---

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-01 | A user can access only their own applications, history and profile. |
| BR-02 | Email addresses are unique and case-insensitive. |
| BR-03 | Application date is required for every status except Saved. When an application moves from Saved to Applied without a date, the system sets it to today's date. |
| BR-04 | Application date cannot be in the future. "Today" for BR-03 and BR-04 is determined in the application's configured time zone (default Asia/Kolkata), not the server's clock. |
| BR-05 | Status can change only through the transitions in section 9.2. |
| BR-06 | A possible duplicate is another application by the same user with the same company name and job title (trimmed, case-insensitive) in a non-terminal status. The system warns the user, who can confirm to save anyway. |
| BR-07 | Terminal statuses (Hired, Not Selected, Withdrawn) cannot be changed in v1. |
| BR-08 | Deleting an application also deletes its history entries. |
| BR-09 | History entries are created only by the system and are read-only. |

---

## 9. Application Status Model

### 9.1 Statuses

| Status | Type | Meaning |
|---|---|---|
| Saved | Pipeline | Job recorded but not yet applied for |
| Applied | Pipeline | Application submitted |
| In Progress | Pipeline | Under review, shortlisted or assessment stage |
| Interview | Pipeline | One or more interview rounds in progress |
| Offer Received | Pipeline | The company has made an offer |
| Hired | Terminal | The user accepted the offer |
| Not Selected | Terminal | Rejected at any stage, or offer withdrawn by the company |
| Withdrawn | Terminal | The user withdrew, including declining an offer |

### 9.2 Allowed transitions

| From | Allowed to |
|---|---|
| Saved | Applied, Withdrawn |
| Applied | In Progress, Interview, Not Selected, Withdrawn |
| In Progress | Interview, Offer Received, Not Selected, Withdrawn |
| Interview | Offer Received, Not Selected, Withdrawn |
| Offer Received | Hired, Not Selected, Withdrawn |
| Hired | None (terminal) |
| Not Selected | None (terminal) |
| Withdrawn | None (terminal) |

Main path: Saved → Applied → In Progress → Interview → Offer Received → Hired. Any non-terminal status can exit to Withdrawn, and any submitted application can exit to Not Selected.

Notes:
- Applied can go straight to Interview, since some companies skip a separate review stage.
- Saved cannot go to Not Selected, since a company can't reject an application that was never submitted.

---

## 10. Use Cases

### UC-01: Register
- **Actor:** Visitor
- **Main flow:**
  1. Visitor opens the Register page.
  2. Enters full name, email, password and password confirmation.
  3. System validates input and checks that the email is not already registered.
  4. System stores the user with a hashed password.
  5. System redirects to the Login page with a success message.
- **Alternative flows:**
  - 3a. Invalid input: the system shows field-level errors.
  - 3b. Email already registered: the system shows "An account with this email already exists."

### UC-02: Log in
- **Actor:** Registered user
- **Main flow:**
  1. User enters email and password.
  2. System verifies the credentials and returns a JWT.
  3. Frontend stores the token and opens the Dashboard.
- **Alternative flow:** 2a. Invalid credentials: the system shows "Invalid email or password" without saying which one is wrong.

### UC-03: Add an application
- **Actor:** Registered user
- **Precondition:** User is logged in.
- **Main flow:**
  1. User clicks Add Application.
  2. Enters job details and selects a status (default: Applied).
  3. Clicks Save.
  4. System validates the input and checks for duplicates.
  5. System saves the application and creates the first history entry.
  6. The application appears in the list and the dashboard counts update.
- **Alternative flows:**
  - 4a. Missing or invalid fields: the system shows validation errors.
  - 4b. Possible duplicate: the system warns the user, who can cancel or confirm "Save anyway".

### UC-04: Update application status
- **Actor:** Registered user
- **Precondition:** The application exists, belongs to the user and is not in a terminal status.
- **Main flow:**
  1. User opens the application details.
  2. Clicks Change Status. The system shows only the allowed next statuses.
  3. User selects the new status and optionally adds a note.
  4. System checks the transition, updates the status and creates a history entry in one transaction.
  5. The details page shows the new status and the updated history.
- **Alternative flow:** 4a. Invalid transition (e.g., from a direct API call): the system rejects it with "Cannot change status from X to Y."

### UC-05: Find applications
- **Actor:** Registered user
- **Main flow:**
  1. User opens All Applications.
  2. Enters a search term, selects status filters and/or a sort order.
  3. System returns matching applications, paginated.
- **Alternative flow:** 3a. No matches: the system shows "No applications match your filters" with a Clear Filters option.

### UC-06: Delete an application
- **Actor:** Registered user
- **Main flow:**
  1. User clicks Delete on an application.
  2. System asks for confirmation.
  3. User confirms; the system deletes the application and its history.
  4. The list and dashboard update.

---

## 11. Acceptance Criteria (v1.0)

v1.0 is complete when all of the following are true:

1. A new user can register, log in and reach an empty dashboard.
2. A logged-in user can add, view, edit and delete applications.
3. User A cannot read, edit or delete User B's applications, through the UI or direct API calls (verified by tests).
4. Invalid status transitions are rejected by the API (verified by unit tests covering every row in 9.2).
5. Every status change appears in the application's history with the correct timestamp.
6. Search, status filter, sort and pagination work together on the applications list.
7. Dashboard counts match the user's actual data.
8. All API errors use the standard error structure (NFR-06).
9. Swagger UI documents all endpoints.
10. The app runs locally with `docker compose up` and is deployed at a public URL.
11. The README includes a project overview, architecture diagram, tech stack, setup steps and a demo GIF or screenshots.

---

## 12. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts | User interface |
| Backend | Java 25 (LTS), Spring Boot, Spring Web, Spring Data JPA, Spring Security, Bean Validation | REST API and business logic |
| Database | MySQL 8 | Data storage |
| Schema migrations | Flyway | Version-controlled SQL scripts (`V1__...sql`, `V2__...sql`) that create and change tables. Each runs once, in order, on startup. |
| Auth | JWT (access token), BCrypt | Authentication and password hashing |
| Manual API testing | Postman | Test endpoints during development. The exported collection is committed to `documentation/`. |
| Automated testing | JUnit 5, Mockito, Spring Boot Test | Unit and integration tests run on every build |
| API docs | springdoc-openapi (Swagger UI) | Live API documentation generated from code |
| Database tool | MySQL Workbench | View tables and run queries |
| Build | Maven, npm | Dependency management and builds |
| DevOps | Docker, Docker Compose, Git + GitHub | Containers, local setup and version control |

---

## 13. Open Questions

| # | Question | Proposed answer |
|---|---|---|
| 1 | Should users be able to undo an accidental change to a terminal status? | v1: no (BR-07). v1.1: allow undoing the latest status change within 24 hours. |
| 2 | Should deleting an application be a soft delete? | v1: hard delete. Revisit if users ask for archive/restore. |
| 3 | Which hosting provider? | Decide during design (options: Render, Railway, Azure free tier with managed MySQL). |
| 4 | JWT storage on the frontend for v1? | localStorage for v1, with a short expiry. Move to HttpOnly cookies + refresh tokens in v1.1. |

---

## Revision History

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 5 Nov 2026 | Sanika Bhatkar | Initial draft |
| 1.0.1 | 5 Nov 2026 | Sanika Bhatkar | Added Postman, MySQL Workbench and purpose column to tech stack |
| 1.0.2 | 5 Nov 2026 | Sanika Bhatkar | Added code and path to error structure (NFR-06), app time zone (BR-04), offers definition (FR-DSH-02) |
| 1.0.3 | 5 Nov 2026 | Sanika Bhatkar | Added light/dark theme requirements (section 6.5) |
| 1.0.4 | 5 Nov 2026 | Sanika Bhatkar | Java version changed from 21 to 25 (LTS) |
