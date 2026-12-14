# Trajectory

A job application tracker: users log the jobs they apply for, move each application through a status pipeline (Saved → Applied → In Progress → Interview → Offer Received → Hired, or Not Selected / Withdrawn), and see their progress on a dashboard.

This is Sanika's portfolio project for her resume, built while following the SDLC phases from Coursera's "Introduction to Software Development". v1.0 to v1.3 are complete and deployed. v1.4 Auto-fill was released and then withdrawn in v1.4.1 (also complete and deployed). v1.5 My Details and v1.6 Follow-ups are complete and deployed. No release is planned next; ideas wait in the Later list (SRS 4.2).

## How to work with Sanika

- She is new to Spring Boot and React. Explain each step: what we are building, why, and how to run and verify it. Keep explanations plain and concise, with analogies and examples.
- Build in small steps. Each step must leave the app in a state that runs and can be tested (Postman for the backend, the browser for the frontend) before moving on.
- She prefers full-file replacements, or very clear click-by-click instructions, over find-and-replace edits.
- She applies the code on her laptop herself, then commits and pushes, then asks Claude to check GitHub. Claude verifies by comparing GitHub with the tested version.
- She pastes documentation changes herself (she doesn't want doc PRs pulled to her laptop). Prefer giving whole updated files built from the latest version on GitHub.
- Ask before adding dependencies, tools or features that are not in the design docs.
- Don't commit or push unless she asks.

## Design documents (source of truth)

All in `documentation/`. Read the relevant one before building a feature, and follow it. If code needs to differ from a doc, say so and update the doc.

| File | Covers |
|---|---|
| `documentation/SRS.md` | Requirements (FR-*, NFR-*), business rules (BR-*), status model and transitions (section 9), acceptance criteria, roadmap (4.2) |
| `documentation/database-design.md` | Tables, columns, indexes, Flyway migration plan |
| `documentation/api-design.md` | Every endpoint, request/response shapes, error codes |
| `documentation/architecture.md` | Layers, package structure, request flows, config variables |

UI wireframes are a separate claude.ai design canvas (not in the repo).

## Environment (Sanika's laptop)

- Windows, PowerShell
- Java 25 (Temurin, LTS); `JAVA_HOME` points to it
- Node.js 24
- MySQL Server 9.1 installed on Windows (service `MySQL91`), MySQL Workbench
- Database `trajectory` with app user `trajectory`@`localhost` (password kept outside the repo)
- IntelliJ IDEA 2025.2.2, Postman, Git, Docker Desktop (WSL 2)
- Two IntelliJ projects are open: `trajectory-project` and `trajectory-frontend`. Neither shows the repo root, so root files (`docker-compose.yml`, `README.md`, `CLAUDE.md`) are edited from the terminal (`notepad <file>`) or File → Open.
- The repo is cloned at `C:\Users\sanik\OneDrive\Documents\Sanika\Internships\Trajectory` (her choice). If Maven or npm reports locked files, pausing OneDrive sync fixes it.

## Tech stack

- Backend: Java 25, Spring Boot 4.1.2, Spring Web MVC, Spring Data JPA (Hibernate 7), Spring Security with its OAuth2 resource server JWT support (HS256), Bean Validation, Flyway, MySQL, BCrypt, springdoc-openapi 3.2.0, Actuator, JUnit 5 + Mockito + AssertJ, Maven wrapper (Maven 3.10.0)
- Frontend: React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8 (import from `react-router`), Axios, React Hook Form, GSAP (animations, from v1.2). The dashboard's status chart uses plain CSS bars; Recharts is not used.
- DevOps: Docker (multi-stage builds), Docker Compose, Nginx (serves the frontend and forwards `/api`)
- Hosting: Render (backend web service from `trajectory-project/Dockerfile`, frontend static site), TiDB Cloud Starter (MySQL-compatible database, AWS Singapore)

## Repository layout

```
trajectory-project/     Spring Boot backend (Dockerfile)
trajectory-frontend/    React frontend (Dockerfile, nginx.conf)
documentation/          Design docs (the Postman requests are kept in Postman, not in the repo)
docker-compose.yml      MySQL + backend + frontend
.env.example            Placeholders for the values Docker Compose needs
```

## Key rules from the design

- Schema changes only through Flyway migrations in `trajectory-project/src/main/resources/db/migration/`. `spring.jpa.hibernate.ddl-auto=validate`. Never edit a migration that has already run (V1–V14 have run locally, in Docker and on TiDB; V9 dropped the V8 table when Auto-fill was removed; V10–V13 are v1.5 My Details; V14 is v1.6 Follow-ups).
- Layered architecture: controller → service → repository. Feature-based packages under `com.trajectory` (`auth`, `user`, `application`, `history`, `dashboard`, `common`; v1.1 adds `file` and `resume`; v1.5 adds `details`).
- Controllers return DTOs, never entities.
- Every query filters by the logged-in user's ID. Another user's resource returns 404, not 403.
- Status transitions live in one class, `StatusTransitionPolicy`, which is unit tested for every row of SRS 9.2.
- A status change and its history entry are saved in one `@Transactional` method.
- "Today" comes from an injected `Clock` in `app.timezone` (default `Asia/Kolkata`). Timestamps are stored and returned in UTC.
- Every error uses the standard JSON shape with a machine-readable `code` (api-design.md 2.4–2.5), built by one `GlobalExceptionHandler`.
- Secrets come from environment variables. Never commit passwords, the JWT secret or database credentials (local, Docker, TiDB or Render). Keep a `.env.example` with placeholders.
- Enums are stored as VARCHAR with `@Enumerated(EnumType.STRING)`.
- Frontend: the theme colours are tokens in `src/index.css` (v1.2 "Workspace" look: warm off-white, white cards, near-black text and buttons, burnt orange accent; Fraunces for headings, Inter for text; light and dark). Use the tokens, not raw colours. Every page must work at 360 px width.

## Build history

- Backend steps 1–10: done (project, migrations, entities, JWT auth, CRUD, status changes and history, search/filter/sort/pagination, dashboard, tests and Swagger, Docker).
- Frontend steps F1–F10: done (setup and design tokens, routing and layout, login/register, applications list, add/edit form, details with status changes and history, dashboard, profile with theme, polish and landing page, Docker with Nginx).
- v1.1 steps R1–R8: done (resumes, see Current status).
- v1.2 steps D1–D9: done (redesign and GSAP animations).
- v1.3 steps U1–U4: done (location suggestions, grouped job sources with Other).
- v1.4 steps A1–A4: built and deployed (Auto-fill), then withdrawn.
- v1.4.1 steps X1–X2: done (Auto-fill removed, V9 drops its table).
- v1.5 steps M1–M10: done (My Details with five tabs, V10–V13).
- v1.6 steps 1–3: done (follow-up dates, Follow-ups due on the dashboard, "No response" flag, V14).
- Deployment: done. Render runs the backend and the static site; TiDB Cloud stores the data. Pushing to `main` redeploys both automatically.

## Current status

### v1.6 Follow-ups (complete, merged into `main` on 14 Dec 2026)

A follow-up date on each application, in-app reminders on the dashboard, and a "No response" flag. The design is in the docs (SRS FR-APP-14, FR-STS-07, FR-DSH-07, BR-22–23, 11.4; database-design `follow_up_date`, V14, decisions 19–20; api-design 7.9, endpoint 47, `followUpsDue` in 8.1, decisions 15–16; architecture `NoResponseRule`, `FollowUpsDue`, `NoResponseBadge`, decision 13).

| Step | Build | Status |
|---|---|---|
| 1 | v1.6 design in the four docs; backend: V14 `job_applications.follow_up_date`, `PATCH /api/applications/{id}/follow-up`, `followUpDate` and `noResponse` on applications, `followUpsDue` in the dashboard summary, 16 new unit tests (190 pass) | Done |
| 2 | Frontend: Follow-up date with "In a week" / "In 2 weeks" on the form, Follow-up card on the details page, "Follow-ups due" box on the dashboard (Done, Remind in a week), orange count next to Dashboard in the sidebar, "No response" badge in the list and on the details page | Done |
| 3 | Full Docker test (fresh database, all 14 migrations, end to end through Nginx), merge `v1.6` into `main`, live check (V14 ran on TiDB) | Done (live check passed) |

v1.6 decisions (Sanika, 14 Dec 2026): kept small so the project could be posted on LinkedIn the same day. Contacts per application, interview rounds, forgot password by email, CSV export and the monthly chart moved to Later. A follow-up is due when its date is today or earlier and the application isn't closed; closed applications keep the date but never remind. Setting or clearing it adds no history entry. "No response" means still at Applied 21 or more days after the application date; it is calculated on every read, never stored (no scheduled job). The dashboard lists at most 10 due follow-ups, oldest first. Reminders are in the app only: no email, no sound (a "ding" was considered and dropped because browsers block sound until the user clicks, and it would repeat on every visit; sound and browser notifications are in Later).

### Earlier releases

#### v1.5 My Details (complete, merged into `main` on 14 Dec 2026)

One page, "My Details", for everything Sanika types again and again into job application forms, each value with a copy button. The design is in the docs (SRS 6.7, 6.7.1, NFR-15, BR-16–21, 11.3; database-design 3.9–3.13 and V10–V13; api-design section 10; architecture `details` package and `/details/*` routes).

| Step | Build | Status |
|---|---|---|
| M1 | v1.5 design in the four docs | Done |
| M2 | Backend: quick details (V10, endpoints 23–27, reorder) and `SensitiveDataGuard` (BR-20), 54 new unit tests (138 pass) | Done |
| M3 | Backend: certifications (V11, endpoints 28–34), certificate files PDF/JPG/PNG (`FileStorageService.storeCertificateFile`), expiry status, 14 new unit tests (152 pass) | Done |
| M4 | Backend: projects and experience (V12, endpoints 35–42), months as `yyyy-MM` stored as the first of the month (`YearMonthConverter`), 14 new unit tests (166 pass) | Done |
| M5 | Frontend: My Details page with tabs (`/details/:tab`), sidebar link, `CopyButton`, Quick details tab (add, edit, delete, move up/down, suggested labels, privacy note) | Done |
| M6 | Frontend: Certifications tab (file upload, PDF or image preview with `FilePreview`, Expired / Expires soon, Copy all) | Done |
| M7 | Frontend: Projects and Experience tabs, "Copy all", shared `SectionTab` (list, add, edit, delete) and `MonthField` (month + year dropdowns) | Done |
| M8 | Education: design in the four docs (FR-DET-10, database-design 3.13, api-design 10.5, endpoints 43–46), backend (V13 `educations`, `expected` flag), 8 new unit tests (174 pass) | Done |
| M9 | Frontend: Education tab (dates copy as DD/MM/YYYY, "Expected" end date), location suggestions for Experience and Education (`LocationSuggestions`), the open tab scrolls into view on phones | Done |
| M10 | Full Docker test (fresh database, all 13 migrations, end to end through Nginx), merge `v1.5` into `main`, live check (V10–V13 ran on TiDB, all five tabs work) | Done (live check passed) |

v1.5 decisions (Sanika, 13 Dec 2026): all four sections in v1.5; a new sidebar page with tabs (not inside Settings); certificate files can be PDF, JPG or PNG (max 2 MB, checked by content, stored in `stored_files`); government ID numbers and passwords are refused on the backend (labels such as Aadhaar, PAN, passport, voter ID, driving licence, password; values that look like an Aadhaar number with a valid check digit, or a PAN) and the page explains why. Max 50 items per section. Quick details can be moved up and down. Project and experience dates are months (`yyyy-MM` in the API, stored as the first day of the month). Copying uses the browser's Clipboard API (no library).

Education (Sanika, 14 Dec 2026, added during v1.5): a fifth tab after Experience. Fields: institution and degree (required), field of study, location, grade (free text, e.g. "8.7 CGPA" or "89%"), start date and end date (both required, full dates, not months, because forms ask for the exact day). The start date can't be in the future; the end date can be, and then shows as "Expected …" (expected graduation); the end can't be before the start. Latest end date first. Dates copy as DD/MM/YYYY. Same limit (50) and ID-number refusal as the other sections.

#### v1.4.1 Remove Auto-fill (complete, merged into `main` on 13 Dec 2026)

v1.4 Auto-fill was merged into `main` and deployed on 13 Dec 2026, then Sanika decided to remove it: it left the job title and company blank on too many real pages (for example EY's SAP SuccessFactors site) and pasted posts. v1.4.1 takes it out completely and puts the app back to how v1.3 worked.

| Step | Build | Status |
|---|---|---|
| X1 | Remove the `autofill` package, its tests and test set, `AUTOFILL_LIMIT_REACHED`, `app.autofill.daily-limit`, the Auto-fill card and the "Auto-filled" mark; `V9__drop_autofill_usage_table.sql` drops the table (V8 stays, because it has run); docs back to v1.3 with notes (SRS 4.2, database-design migration plan) | Done |
| X2 | Push `v1.4.1`, merge into `main`, check that V9 runs on TiDB and the live form has no Auto-fill card | Done (live check passed) |

What v1.4 taught (for a future attempt): free, rule-based reading works when a page has schema.org JobPosting data in JSON-LD (Deloitte worked), but some portals use Microdata (SAP SuccessFactors) or build the page with JavaScript, LinkedIn and Naukri need a login, and pasted posts rarely label the title and company. Sanika wants any future version to be free, give the best possible result, and never be written for one particular job site. Ideas: read all three JobPosting formats (JSON-LD, Microdata, RDFa); tap-to-use suggestions for the title and company in pasted text; AI with a spending cap only if needed. The full v1.4 code is in the Git history (commits 294e993 to 0e4ea47).

#### v1.3 Form upgrades (complete, merged into `main` on 13 Dec 2026)

Asked for by Sanika after v1.2: a quicker Location box and more "Where you found it" options. The design is in the docs (SRS FR-APP-12, FR-APP-13, BR-15, 6.2.1 and 11.2; database-design 3.2 and V7; api-design 3.3, 3.5, 7.2 and 7.8).

| Step | Build | Status |
|---|---|---|
| U1 | v1.3 design in the four docs; roadmap reordered (v1.4 Auto-fill, v1.5 My Details, v1.6 Contacts) | Done |
| U2 | Backend: 14 new `JobSource` values, `jobSourceOther` (migration V7, BR-15), `GET /api/applications/locations`, 6 new unit tests (84 pass) | Done |
| U3 | Frontend: grouped "Where you found it" with an "Other" box (focused when picked; shown on the details page as "Other: …"); location suggestions while typing | Done |
| U4 | Full Docker test, merge `v1.3` into `main`, live check (V7 runs on TiDB on the first deploy) | Done |

v1.3 decisions: location suggestions use a native `<datalist>` (no new library): the user's own past locations first, then a built-in list of Indian cities and "Remote" in `utils/locations.ts`. No external places service (no key, no cost). The "Other" text is optional, at most 100 characters, and cleared when another source is chosen. Job source options are grouped: job portals, direct (company website, referral, recruiter), campus and events, social and communities, then Other.

v1.2 is complete and live: the "Workspace" redesign of every page (sidebar layout, Settings with tabs, new Dashboard, Applications, details, form, Resumes, Log in and Register) with GSAP animations. Frontend only; no backend or database changes.

v1.1 is complete and live (resumes with versions, a resume per application, side-by-side PDF preview, Security page, avatar account menu). 78 backend unit tests pass. The design is in the docs (SRS 6.6 and BR-10–14, database-design 3.5–3.8, api-design section 9).

| Step | Build | Status |
|---|---|---|
| R1 | v1.1 design in the four docs | Done |
| R2 | Backend: file storage, resumes with versions (migrations V4, V5, endpoints, tests) | Done |
| R3 | Backend: link a resume version to applications, "required except Saved", Saved → Applied asks for one (V6, tests) | Done |
| R4 | Frontend: Resumes page (create, new version, preview, rename, delete) | Done |
| R5 | Frontend: resume picker and upload in the Add/Edit form, side-by-side PDF preview | Done |
| R6 | Frontend: resume on the details page, Change status dialog asks for a resume (pre-selects the latest version of the most recently updated resume) | Done |
| R7 | Frontend: Security page (Change password moves off Profile), avatar account menu | Done |
| R8 | Nginx upload limit (`client_max_body_size 3m`), full Docker test, merge `v1.1` into `main`, live check | Done |

v1.1 decisions: resume files are stored in the database (Render has no permanent disk), in a generic `stored_files` table that later features reuse. PDF only, max 2 MB, checked by content. Max 10 resumes and 10 versions each. Applications link to an exact version. Deleting a version never deletes applications.

Workflow for each release: build on a Git branch named after the release (for example `v1.2`), push it, and merge into `main` only when the release is finished. Render deploys only `main`. A branch with new migrations must not be mixed with `main` on the local database.

#### v1.2 Quality and Motion (complete, merged into `main` on 13 Dec 2026)

The redesign of what already exists, plus animations. No new features or backend changes. The chosen design is the "Workspace" direction on the claude.ai design canvas "Trajectory redesign concepts": a calm, Notion-like look with a left sidebar (a slide-in menu on phones) and one Settings page with tabs.

| Step | Build | Status |
|---|---|---|
| D1 | New colours and fonts (tokens), GSAP, page-entrance animation | Done |
| D2 | Landing page redesign (moved up from the end at Sanika's request): hero with an animated app preview, how it works, three feature cards, status colour tokens (the "How it's built", theme and privacy blocks were removed at Sanika's request) | Done |
| D3 | Sidebar layout (slide-in menu on phones), account menu in the sidebar footer, pages open at the top | Done |
| D4 | One Settings page with tabs: Profile, Security, Appearance (replaces Profile and Security; old URLs redirect) | Done |
| D5 | Dashboard redesign (four totals, pipeline columns, applications per week, recent activity) | Done |
| D6 | Applications list redesign (status chips with counts, table, page numbers); sidebar search (Ctrl K), counts and Pipeline shortcuts | Done |
| D7 | Application details redesign (breadcrumb, progress bar that fills in, facts, history newest first, "Resume sent" card) and the Change status and Delete dialogs | Done |
| D8 | Add/Edit form (resume card with preview on the right) and Resumes page (one open resume card with its versions, a ⋯ menu for Rename and Delete); shared `Breadcrumb`; `PageHeader` removed; `color-scheme` set so the date picker icon, scrollbars and dropdown lists follow the theme | Done |
| D9 | Log in and Register redesign (rising path that draws itself), 404 page, final check of every page in light, dark, phone and reduced motion, full Docker test, merge into `main` and live check | Done |

v1.2 decisions: GSAP is the animation library (its free "Standard no-charge" licence; ScrollTrigger, included in the `gsap` package, runs the landing page's scroll reveals). Every animation respects the "reduce motion" setting. Fonts and sizes follow the designs: Fraunces headings at weight 500 with letter-spacing -0.02em (`tracking-display`), Inter for everything else at the designs' sizes (labels 13 px semibold, inputs 44 px tall with 15 px text and 10 px corners), and the designs' logo (a rounded badge with a rising line and "Trajectory" in Inter bold; orange badge on dark panels). Every size is written in rem (design px / 16), and `html { font-size: 87.5% }` in `index.css` scales the whole app to 87.5% of the designs, at Sanika's request; that one number is the app's zoom. Pages fill the whole width beside the sidebar (up to 120rem, then centred), not the designs' 1180 px artboard width, at Sanika's request.

Dashboard and Applications use only data the API already has (no backend change in v1.2). So a few things in the designs are left out or reworded: interview dates ("Next: Tue, 15 Dec"), offer reply-by dates, the Resume column and resume lines on cards (the list endpoint doesn't return the resume), the List/Board switch, and "My details" in the sidebar (v1.5). On the details page the "Next interview" card is left out (no interview dates yet); Delete stays as a quiet text button and the Job description card is kept. For Not selected and Withdrawn, the progress bar fills up to the stage the application left from (read from its history) and says "Ended as … after …". The counts come from `/dashboard/summary`, which Layout loads on every page change (`useLiveSummary`). "Active" means every status that isn't closed, so its hint says "Still in play" rather than the design's "Applied, in progress, interview". Other libraries (shadcn/ui, TanStack Query + Sonner, Vitest + React Testing Library) are still undecided: show a demo and ask before adding any.

Ideas shown on the canvas but not in v1.2 (need new data or backend work): a pipeline board (cards grouped by status) on the dashboard and a List/Board switch on Applications; an interview date per application (fits interview round tracking, in Later).

Roadmap (order changed again on 13 Dec 2026: Form upgrades, then Auto-fill, then My Details):
- v1.3 Form upgrades: done (see above).
- v1.4 Auto-fill: withdrawn (see v1.4.1 above).
- v1.5 My Details: done (see above). Quick details, certifications (with a PDF, JPG or PNG), projects, experience and education, each with copy buttons; government ID numbers and passwords are refused.
- v1.6 Follow-ups: done (see above). Contacts moved to Later.
- Later (SRS 4.2, no order decided): contacts per application, email reminders, sound and browser notifications for follow-ups, interview round tracking, forgot password by email, refresh tokens with HttpOnly cookies, CSV export, monthly statistics and an upcoming interviews widget, CI/CD pipeline.
- Later: Auto-fill, rethought (see v1.4.1 above). AI with the Claude API only if the free options aren't good enough (needs approval for the Anthropic Java SDK, an API key, a per-user daily limit and a monthly spending cap; Sanika suggested $2 a month).

## Notes

- Main class is `com.trajectory.TrajectoryProjectApplication`; group ID `com.trajectory`.
- JWT: `JwtService` issues HS256 tokens; `JwtConfig` provides the `JwtEncoder` and `JwtDecoder`; Spring Security's resource server validates tokens. No hand-written filter. `JsonAuthenticationEntryPoint` returns the standard 401 JSON.
- Errors: `ApiException` subclasses carry an `ErrorCode`; `GlobalExceptionHandler` builds `ErrorResponse`. `METHOD_NOT_ALLOWED` (405) was added beyond the original design.
- Boot 4 / Hibernate 7 specifics: enum columns need `@JdbcTypeCode(SqlTypes.VARCHAR)` to validate against VARCHAR; Jackson 3 lives in `tools.jackson` (annotations still in `com.fasterxml.jackson.annotation`); starters are `spring-boot-starter-webmvc`, `spring-boot-starter-security-oauth2-resource-server`, per-feature `*-test` starters.
- `TrajectoryProjectApplicationTests.contextLoads` needs a real MySQL and the env vars; run unit tests with `-Dtest=...` when those aren't set.
- Local run: IntelliJ with env vars in the run configuration and the Windows `MySQL91` service started (it doesn't always start after a reboot: "Connection refused" means start it in Services). Frontend: `npm run dev` in `trajectory-frontend` (port 5173).
- Docker run: `docker compose up --build` from the repo root with a root `.env`; Docker Desktop must be running. App on http://localhost:5173 (Nginx), API on 8080, Docker MySQL on host port 3307. Local and Docker both use 8080 and 5173, so run one or the other. Each setup has its own database and accounts.
- Nginx allows request bodies up to 3 MB (`client_max_body_size`; its default of 1 MB would block resume uploads). Nginx forwards `/api` with `proxy_set_header Host $http_host` (keeps the port, so Spring treats requests as same-origin). The frontend Docker build sets `VITE_API_BASE_URL=/api`.
- `package-lock.json` must list all platforms. If it is regenerated, delete `node_modules` and `package-lock.json` first, then `npm install`, or the Linux Docker build fails.
- Deployment settings (values live only on Render): backend env vars `DB_URL` (`jdbc:mysql://<TiDB host>:4000/trajectory?sslMode=VERIFY_IDENTITY`), `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` (separate from local), `JWT_EXPIRATION_MINUTES`, `APP_TIMEZONE`, `CORS_ALLOWED_ORIGIN` (the static site's exact URL, no trailing slash), `PORT=8080`; health check `/actuator/health`. Static site: root `trajectory-frontend`, build `npm ci && npm run build`, publish `dist`, env `VITE_API_BASE_URL` (the backend's exact URL + `/api`; it is baked in at build time, so changing it needs a rebuild) and `NODE_VERSION=24`; rewrite rule `/*` → `/index.html`. Render may add letters to service names (the backend is `trajectory-api-xs0n`), so always copy URLs from the dashboard.
- The free Render backend sleeps after 15 minutes idle; the first request then takes about a minute.
- Claude's sandbox has no general internet access (no DNS for most sites), so real web pages are tested on Sanika's laptop or the live site.
- PowerShell: wrap secret values in single quotes (`$` inside double quotes is a variable). Avoid `$` in `.env` values too (Docker Compose treats it the same way).
- `JAVA_HOME` must point to the Java 25 JDK (it once pointed to Java 17 and broke the Maven build).
- IntelliJ's Maven sync once failed with "Unable to create injector" (Guice) on the Maven 3.10.0 wrapper; reopening the project from `pom.xml` fixed it. If it returns, set Maven home to Bundled or pin the wrapper to Maven 3.9.16.
- The repo lives in OneDrive. OneDrive once corrupted `.git`, locks `target/` and `node_modules`, and once caused old copies of docs to be committed (commit a638ed5 reverted api-design.md and architecture.md); moving the repo outside OneDrive would avoid this.
