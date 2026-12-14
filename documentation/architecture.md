# Trajectory – System Architecture

| Item | Detail |
|---|---|
| Product | Trajectory |
| Document | System Architecture |
| Version | 1.0 (Draft) |
| Author | Sanika Bhatkar |
| Date | 5 November 2026 |
| Status | For review |
| Related | `SRS.md`, `database-design.md`, `api-design.md` |

---

## 1. Overview

Trajectory is a three-tier web application:

| Tier | Component | Technology | Responsibility |
|---|---|---|---|
| Presentation | Frontend | React, TypeScript, Vite, Tailwind CSS | Pages, forms, dashboard, client-side validation |
| Application | Backend | Spring Boot, Java 25 | REST API, security, validation, business rules |
| Data | Database | MySQL 8 | Persistent storage |

The tiers communicate only through defined interfaces:

- The frontend talks to the backend only through the REST API in `api-design.md`, over HTTPS with JSON.
- Only the backend talks to the database. The browser never connects to MySQL.

---

## 2. System Diagram

```mermaid
flowchart LR
  user([User's browser])

  subgraph FE[Frontend: React SPA]
    pages[Pages and components]
    api[Axios API client]
    pages --> api
  end

  subgraph BE[Backend: Spring Boot]
    sec[Security filter chain<br/>JWT validation, CORS]
    ctrl[Controllers]
    svc[Services]
    repo[Repositories]
    sec --> ctrl --> svc --> repo
  end

  db[(MySQL 8)]
  fly[Flyway migrations]

  user -->|HTTPS| FE
  api -->|REST + JSON<br/>Authorization: Bearer JWT| sec
  repo -->|JDBC| db
  fly -.->|runs on startup| db
```

---

## 3. Backend Architecture

### 3.1 Layers

The backend uses a layered architecture (NFR-11). Each layer calls only the layer below it.

```mermaid
flowchart TB
  req[HTTP request] --> filter
  filter[Spring Security bearer token filter<br/>validates JWT, sets current user] --> controller
  controller[Controller<br/>maps HTTP to Java, validates DTOs with @Valid] --> service
  service[Service<br/>business rules, ownership checks, transactions] --> repository
  repository[Repository<br/>Spring Data JPA queries] --> database[(MySQL)]
  controller -. exceptions .-> handler[GlobalExceptionHandler<br/>builds standard error JSON]
  service -. exceptions .-> handler
```

| Layer | Does | Doesn't |
|---|---|---|
| Security filter | Spring Security's OAuth2 resource server support reads the `Authorization` header, validates the JWT with the `JwtDecoder` bean and sets the current user. Rejections return the standard 401 JSON through `JsonAuthenticationEntryPoint`. | Business logic |
| Controller | Maps URLs to methods, validates request DTOs (`@Valid`), returns response DTOs and status codes | Business rules, database access |
| Service | Business rules (BR-01 to BR-14), status transitions, duplicate check, ownership, transactions (`@Transactional`) | HTTP details |
| Repository | Database queries (Spring Data JPA interfaces) | Business rules |
| Entity | Maps a Java class to a table | Leave the backend. Entities are converted to DTOs before returning (NFR-11). |
| GlobalExceptionHandler | Turns every exception into the standard error JSON (NFR-06) | Anything else |

### 3.2 Package structure

Packages are organized by feature, not by layer, so everything for one feature sits together.

```
com.trajectory
├── TrajectoryProjectApplication.java
├── auth/            AuthController, AuthService, JwtService (issues tokens), DTOs
├── user/            UserController, UserService, UserRepository, User entity, DTOs
├── application/     JobApplicationController, JobApplicationService, JobApplicationRepository,
│                    JobApplication entity, StatusTransitionPolicy, NoResponseRule (v1.6: BR-23), DTOs, enums
├── history/         StatusHistoryService, StatusHistoryRepository, StatusHistory entity, DTOs
├── dashboard/       DashboardController, DashboardService (v1.6: also the follow-ups due), DTOs
├── file/            StoredFile and StoredFileData entities, FileStorageService (type check from content:
│                    PDF, and JPG/PNG for certificates since v1.5; size limit)   (v1.1)
├── resume/          ResumeController, ResumeService, Resume and ResumeVersion entities, repositories, DTOs (v1.1)
├── details/         My Details (v1.5): QuickDetail, Certification, Project, Experience and Education, each with its
│                    controller, service, repository, entity and DTOs; SensitiveDataGuard (BR-20: refuses
│                    government ID numbers and passwords); YearMonthConverter (months stored as DATE)
└── common/
    ├── config/      SecurityConfig, JwtConfig, CorsConfig, OpenApiConfig, ClockConfig
    ├── exception/   GlobalExceptionHandler, JsonAuthenticationEntryPoint, ErrorResponse, ErrorCode,
    │                ApiException and its subclasses
    └── dto/         PageResponse
```

`StatusTransitionPolicy` holds the transition table from SRS 9.2 in one class, so it can be unit tested on its own (NFR-12) and used for both validation and `allowedNextStatuses`.

`SensitiveDataGuard` is one class used by every My Details service, so the BR-20 check is the same everywhere and is unit tested on its own (NFR-12, NFR-15). It also checks the Aadhaar check digit (the Verhoeff algorithm), so most ordinary 12-digit numbers aren't refused.

`ClockConfig` provides a `Clock` bean set to `app.timezone` (Asia/Kolkata). Every "today" check uses it (BR-03, BR-04, and since v1.6 the follow-ups due and "No response", BR-22–23), and tests can replace it with a fixed date.

`JwtConfig` provides the `JwtEncoder` (used by `JwtService` to sign tokens at login) and the `JwtDecoder` (used by Spring Security to check them on every request). Both use the HS256 key from `JWT_SECRET`. There is no hand-written JWT filter: Spring Security's built-in resource server support does the checking.

---

## 4. Request Flows

### 4.1 Login

```mermaid
sequenceDiagram
  actor U as User
  participant F as Frontend
  participant A as AuthController
  participant S as AuthService
  participant R as UserRepository
  participant J as JwtService

  U->>F: Enter email and password
  F->>A: POST /api/auth/login
  A->>S: login(request)
  S->>R: findByEmail(lowercased email)
  R-->>S: User (or empty)
  S->>S: BCrypt check password
  alt Credentials valid
    S->>J: generateToken(userId, email)
    J-->>S: JWT (expires in 60 min)
    S-->>A: AuthResponse
    A-->>F: 200 OK + accessToken
    F->>F: Store token, open Dashboard
  else Invalid
    S-->>A: InvalidCredentialsException
    A-->>F: 401 INVALID_CREDENTIALS
    F->>U: "Invalid email or password"
  end
```

### 4.2 Authenticated request: change status

This flow shows every layer, the ownership check and the single transaction (NFR-09).

```mermaid
sequenceDiagram
  participant F as Frontend
  participant Fl as Security filter (bearer token)
  participant C as JobApplicationController
  participant S as JobApplicationService
  participant P as StatusTransitionPolicy
  participant R as Repositories
  participant D as MySQL

  F->>Fl: PATCH /api/applications/12/status + Bearer JWT
  Fl->>Fl: Validate token, set current user
  alt Token missing or invalid
    Fl-->>F: 401 UNAUTHORIZED
  end
  Fl->>C: Forward request
  C->>C: Validate body (@Valid)
  C->>S: changeStatus(userId, 12, request)
  Note over S,D: @Transactional — all or nothing
  S->>R: findByIdAndUserId(12, userId)
  R->>D: SELECT
  alt Not found or not owned
    S-->>C: NotFoundException → 404
  end
  S->>P: isAllowed(currentStatus, newStatus)
  alt Not allowed
    S-->>C: InvalidStatusTransitionException → 409
  end
  S->>R: Update application status
  S->>R: Insert history entry
  R->>D: UPDATE + INSERT, then COMMIT
  S-->>C: ApplicationDetail DTO
  C-->>F: 200 OK
```

---

## 5. Frontend Architecture

### 5.1 Structure

```
src/
├── main.tsx, App.tsx       Entry point and routes
├── api/                    Axios client and one module per resource (auth, applications, dashboard, users, resumes,
│                           details (v1.5))
├── auth/                   AuthContext (current user, token, login/logout), ProtectedRoute
├── theme/                  ThemeContext (Light / Dark / System, saved in localStorage)
├── hooks/                  useLiveSummary (v1.2: the dashboard counts, loaded by Layout on every page
│                           change and shared with the sidebar and pages)
├── motion/                 GSAP animation helpers (v1.2): usePageEnter (sections slide in on each page),
│                           useLandingMotion (landing page hero, moving card, scroll reveals)
├── pages/                  Landing, Login, Register, Dashboard, ApplicationsList,
│                           ApplicationForm, ApplicationDetails, Resumes, NotFound,
│                           settings/ (v1.2: Settings page with ProfileTab, SecurityTab, AppearanceTab),
│                           details/ (v1.5: My Details page with QuickDetailsTab, CertificationsTab,
│                           ProjectsTab, ExperienceTab, EducationTab; SectionTab is the list, add, edit
│                           and delete they share; MonthField picks a month and a year)
├── components/             Shared UI: Layout (v1.2: sidebar beside the page, scrolls to the top on each page),
│                           Sidebar (v1.2: logo, search with Ctrl K, links with counts, Pipeline shortcuts,
│                           account menu at the bottom; hidden on phones),
│                           MobileNav (v1.2: phone top bar and slide-in menu, a <dialog> animated with GSAP),
│                           StatusBadge, Pagination, ConfirmDialog, EmptyState, Breadcrumb (v1.2),
│                           ChangeStatusDialog, HistoryTimeline, PageTitle,
│                           ResumePicker, UploadResumeDialog, PdfPreview, SettingsCard (cards for the Settings tabs),
│                           AccountMenu (avatar menu; v1.2: in the sidebar footer, opens upward with Settings, theme, Log out),
│                           CopyButton (v1.5: copies a value and confirms with "Copied"), FilePreview (v1.5: PDF or image),
│                           FollowUpsDue (v1.6: the dashboard's reminders with Done and Remind in a week),
│                           NoResponseBadge (v1.6)
├── types/                  TypeScript types matching the API data shapes
└── utils/                  Enum labels, date formatting, statusStyle (v1.2: each status's colours),
                            locations (v1.3: the built-in city list for location suggestions)
```

### 5.2 Routes

| Path | Page | Access |
|---|---|---|
| `/` | Landing | Public |
| `/login` | Login | Public |
| `/register` | Register | Public |
| `/dashboard` | Dashboard | Logged in |
| `/applications` | Applications list | Logged in |
| `/applications/new` | Add application | Logged in |
| `/applications/:id` | Application details and history | Logged in |
| `/applications/:id/edit` | Edit application | Logged in |
| `/resumes` | Resumes | Logged in |
| `/settings/profile` | Settings: name and email (`/settings` and the old `/profile` redirect here) | Logged in |
| `/settings/security` | Settings: change password (the old `/security` redirects here) | Logged in |
| `/settings/appearance` | Settings: Light, Dark or System theme | Logged in |
| `/details/quick` | My Details: quick details (`/details` redirects here) (v1.5) | Logged in |
| `/details/certifications` | My Details: certifications | Logged in |
| `/details/projects` | My Details: projects | Logged in |
| `/details/experience` | My Details: experience | Logged in |
| `/details/education` | My Details: education | Logged in |
| `*` | Not found | Public |

`ProtectedRoute` redirects to `/login` when there's no token.

### 5.3 API client

One shared Axios instance handles cross-cutting behaviour so pages don't repeat it:

| Interceptor | Behaviour |
|---|---|
| Request | Adds `Authorization: Bearer <token>` when a token is stored |
| Response | On `401` from a protected endpoint: clear the token and redirect to `/login` |

The base URL comes from the `VITE_API_BASE_URL` environment variable.

---

## 6. Environments

### 6.1 Local development

Two ways to run locally:

| Mode | How | Used for |
|---|---|---|
| Day-to-day development | MySQL installed on Windows. Backend run from IntelliJ. Frontend with `npm run dev`. | Fast reloads while coding |
| Full stack | `docker compose up` runs all three containers | Checking everything works together (NFR-14) |

```mermaid
flowchart LR
  browser([Browser]) -->|localhost:5173| fe
  subgraph compose[Docker Compose]
    fe[frontend<br/>Nginx serving React build]
    be[backend<br/>Spring Boot :8080]
    db[(mysql<br/>MySQL 8 :3306)]
    vol[(mysql-data volume)]
    fe -->|/api| be
    be --> db
    db --- vol
  end
```

| Container | Image | Port | Notes |
|---|---|---|---|
| `mysql` | `mysql:8.4` | 3307 → 3306 | Data kept in a named volume, so it survives restarts. Host port 3307 avoids clashing with a locally installed MySQL on 3306. |
| `backend` | Built from `trajectory-project/Dockerfile` | 8080 | Starts after MySQL is healthy. Health check: `/actuator/health`. |
| `frontend` | Built from `trajectory-frontend/Dockerfile` | 5173 → 80 | Nginx serves the built React files |

### 6.2 Production

Hosting provider to be decided before deployment (SRS open question 3). Planned layout:

| Component | Hosted as |
|---|---|
| Frontend | Static site (built files) |
| Backend | Docker container on a cloud platform |
| Database | Managed MySQL service |

All traffic uses HTTPS, provided by the hosting platform.

---

## 7. Configuration

All environment-specific values come from environment variables (NFR-03). Nothing secret is committed to Git. The repo includes a `.env.example` with placeholder values.

### 7.1 Backend

| Variable | Example | Purpose |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/trajectory` | Database connection |
| `DB_USERNAME` | `trajectory` | Database user |
| `DB_PASSWORD` | *(secret)* | Database password |
| `JWT_SECRET` | *(secret, at least 32 bytes)* | Signs JWTs (HS256) |
| `JWT_EXPIRATION_MINUTES` | `60` | Token lifetime (NFR-02) |
| `CORS_ALLOWED_ORIGIN` | `http://localhost:5173` | Frontend URL allowed to call the API (NFR-04) |
| `APP_TIMEZONE` | `Asia/Kolkata` | Defines "today" (BR-03, BR-04) |

### 7.2 Frontend

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Backend API address |

---

## 8. Cross-Cutting Concerns

| Concern | How it's handled |
|---|---|
| Authentication | Stateless JWT (HS256). `JwtService` issues tokens at login; Spring Security's resource server support validates them on every request. |
| Authorization | Every repository query includes the user ID. Other users' data returns `404` (NFR-01). |
| Password storage | BCrypt (FR-AUTH-03) |
| Validation | Bean Validation on request DTOs. Business rules in services. Frontend validation only for user experience (NFR-05). |
| Error handling | One `GlobalExceptionHandler` builds every error response (NFR-06) |
| Transactions | `@Transactional` on service methods that write. Status change and history entry commit together (NFR-09). |
| Schema changes | Flyway only. Hibernate set to `validate` (NFR-08). |
| API documentation | springdoc-openapi generates Swagger UI from the controllers (NFR-13) |
| Health monitoring | Spring Boot Actuator `/actuator/health` |
| Logging | SLF4J with Logback (Spring Boot default). Never logs passwords or tokens. |
| Time | One `Clock` bean in `APP_TIMEZONE`. Timestamps stored and returned in UTC. |

---

## 9. Design Decisions

| # | Decision | Reason |
|---|---|---|
| 1 | Separate frontend and backend (SPA + REST API) | Each can be built, tested and deployed independently. Industry-standard structure for full-stack roles. |
| 2 | Stateless JWT instead of server sessions | No session storage on the server. Works the same behind any host or multiple instances. |
| 3 | Feature-based packages | All code for a feature is in one place, which is easier to navigate than one huge `controller/` folder. |
| 4 | Transition rules in one `StatusTransitionPolicy` class | One source of truth, easy to unit test, reused for validation and `allowedNextStatuses`. |
| 5 | Injected `Clock` bean | Consistent time zone everywhere. Tests can fix the date. |
| 6 | One repository with `trajectory-project/` (backend) and `trajectory-frontend/` | Simpler for a portfolio project: one link, one README, one Docker Compose file. |
| 7 | Nginx serves the frontend in Docker | Small, fast image that serves static files. Matches production hosting. |
| 8 | Spring Security's built-in JWT support (`spring-boot-starter-security-oauth2-resource-server`) instead of a hand-written filter or a third-party JWT library | Official, maintained by the Spring team and made for Spring Boot 4. Less security-critical code to write and maintain. |
| 9 | Upload limits set in three layers: Nginx (`client_max_body_size`), Spring (`spring.servlet.multipart.max-file-size`) and the service (BR-11) | Each layer rejects an oversized upload early with a clear error. |
| 10 | PDFs previewed by loading them with the user's token into a temporary browser URL | The file endpoint needs the JWT, so a plain link can't be used. Phones that can't show PDFs inline get "Open" and "Download" buttons instead. |
| 11 | Copy buttons use the browser's Clipboard API (`navigator.clipboard.writeText`) | Built into every modern browser, so no library is needed. It works on `localhost` and HTTPS, which covers local, Docker and the deployed site. |
| 12 | My Details is one page with tabs that have their own addresses, like Settings | One place for everything typed into forms, and Back and bookmarks still work. |
| 13 | Reminders are shown in the app, not sent by email | Email needs a sending service and secret keys, and free hosting may block it. In-app reminders need neither (email reminders are in Later). |

---

## Revision History

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 5 Nov 2026 | Sanika Bhatkar | Initial draft |
| 1.0.1 | 5 Nov 2026 | Sanika Bhatkar | Java version changed from 21 to 25 |
| 1.1 | 19 Nov 2026 | Sanika Bhatkar | Updated to match the built backend: `trajectory-project` folder, Spring Security's built-in JWT validation, `JwtConfig`, main class name, `mysql:8.4` on host port 3307 |
| 1.2 | 1 Dec 2026 | Sanika Bhatkar | v1.1: `file` and `resume` packages, Resumes and Security pages, resume components, upload limits and PDF preview decisions; frontend tree matches the built app |
| 1.2.1 | 12 Dec 2026 | Sanika Bhatkar | Added `SettingsCard` and `AccountMenu` (the main nav is Dashboard, Applications, Resumes; Profile, Security, theme and Log out moved into the avatar menu) |
| 1.3 | 12 Dec 2026 | Sanika Bhatkar | v1.2 started: GSAP and the `motion/` folder |
| 1.3.1 | 12 Dec 2026 | Sanika Bhatkar | v1.2 D3: `Sidebar` and `MobileNav`; `Layout` uses a left sidebar; `AccountMenu` moved to the sidebar footer |
| 1.3.2 | 12 Dec 2026 | Sanika Bhatkar | v1.2 D4: one Settings page with tabs replaces Profile and Security; routes table updated (`/resumes`, `/settings/*`, old URLs redirect) |
| 1.3.3 | 12 Dec 2026 | Sanika Bhatkar | v1.2 D5–D6: `hooks/useLiveSummary`, `utils/statusStyle`; sidebar search, counts and Pipeline shortcuts |
| 1.3.4 | 12 Dec 2026 | Sanika Bhatkar | v1.2 D8: `Breadcrumb` component added (details and form pages); `PageHeader` removed |
| 1.4 | 13 Dec 2026 | Sanika Bhatkar | v1.3 Form upgrades: `utils/locations` |
| 1.5 | 13 Dec 2026 | Sanika Bhatkar | v1.5 My Details: `details` package, `SensitiveDataGuard`, certificate images in `file`, `/details/*` routes, `CopyButton`, `FilePreview`, decisions 11–12 |
| 1.5.1 | 14 Dec 2026 | Sanika Bhatkar | v1.5: Education (`details` package, `/details/education`), `SectionTab` and `MonthField` |
| 1.6 | 14 Dec 2026 | Sanika Bhatkar | v1.6 Follow-ups: `NoResponseRule`, follow-ups due in `DashboardService`, `FollowUpsDue` and `NoResponseBadge`, decision 13 |
