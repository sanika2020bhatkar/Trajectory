# Trajectory

A job application tracker: users log the jobs they apply for, move each application through a status pipeline (Saved → Applied → In Progress → Interview → Offer Received → Hired, or Not Selected / Withdrawn), and see their progress on a dashboard.

This is Sanika's portfolio project for her resume, built while following the SDLC phases from Coursera's "Introduction to Software Development". Planning and design are complete. Development starts now.

## How to work with Sanika

- She is new to Spring Boot backends (she has built a basic notes app and a library management system). Explain each step: what we are building, why, and how to run and verify it. Keep explanations plain and concise.
- Build in small steps. Each step must leave the app in a state that runs and can be tested in Postman before moving on.
- For changes to existing files, show find-and-replace edits, not full-file rewrites, unless a rewrite is genuinely needed.
- Ask before adding dependencies, tools or features that are not in the design docs.
- Don't commit or push unless she asks.

## Design documents (source of truth)

All in `documentation/`. Read the relevant one before building a feature, and follow it. If code needs to differ from a doc, say so and update the doc.

| File | Covers |
|---|---|
| `documentation/SRS.md` | Requirements (FR-*, NFR-*), business rules (BR-*), status model and transitions (section 9), acceptance criteria |
| `documentation/database-design.md` | Tables, columns, indexes, Flyway migration plan |
| `documentation/api-design.md` | Every endpoint, request/response shapes, error codes |
| `documentation/architecture.md` | Layers, package structure, request flows, config variables |

UI wireframes are a separate claude.ai design canvas (not in the repo).

## Environment (Sanika's laptop)

- Windows, PowerShell
- Java 25 (Temurin, LTS); `JAVA_HOME` points to it
- MySQL Server 9.1 installed on Windows (service `MySQL91`), MySQL Workbench
- Database `trajectory` with app user `trajectory`@`localhost` (password kept outside the repo)
- IntelliJ IDEA 2026.1.3 (has the Spring Boot project generator), Postman, Git
- No Docker yet. It is installed in step 10.
- The repo is cloned at `C:\Users\sanik\OneDrive\Documents\Sanika\Internships\Trajectory` (her choice). If Maven reports locked files, pausing OneDrive sync fixes it.

## Tech stack

- Backend: Java 25, Spring Boot 4.1.2, Spring Web MVC, Spring Data JPA (Hibernate 7), Spring Security with its OAuth2 resource server JWT support (HS256), Bean Validation, Flyway, MySQL, BCrypt, springdoc-openapi 3.2.0, Actuator, JUnit 5 + Mockito + AssertJ, Maven wrapper (Maven 3.10.0), Docker
- Frontend (later): React, TypeScript, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts

## Repository layout

```
trajectory-project/     Spring Boot app (backend)
trajectory-frontend/    React app (after the backend)
documentation/          Design docs and the Postman collection
```

## Key rules from the design

- Schema changes only through Flyway migrations in `trajectory-project/src/main/resources/db/migration/`. `spring.jpa.hibernate.ddl-auto=validate`. Never edit a migration that has already run.
- Layered architecture: controller → service → repository. Feature-based packages under `com.trajectory` (`auth`, `user`, `application`, `history`, `dashboard`, `common`).
- Controllers return DTOs, never entities.
- Every query filters by the logged-in user's ID. Another user's resource returns 404, not 403.
- Status transitions live in one class, `StatusTransitionPolicy`, which is unit tested for every row of SRS 9.2.
- A status change and its history entry are saved in one `@Transactional` method.
- "Today" comes from an injected `Clock` in `app.timezone` (default `Asia/Kolkata`). Timestamps are stored and returned in UTC.
- Every error uses the standard JSON shape with a machine-readable `code` (api-design.md 2.4–2.5), built by one `GlobalExceptionHandler`.
- Secrets come from environment variables. Never commit passwords or the JWT secret. Keep a `.env.example` with placeholders.
- Enums are stored as VARCHAR with `@Enumerated(EnumType.STRING)`.

## Backend build plan

| Step | Build | Done when |
|---|---|---|
| 1 | Create the project (Spring Initializr), connect to MySQL, Actuator health | App starts; `GET /actuator/health` returns `UP` |
| 2 | Flyway migrations V1–V3 | Tables exist in MySQL and match database-design.md |
| 3 | Entities and repositories | App starts with `ddl-auto=validate` |
| 4 | Register and login with JWT, Spring Security config, CORS | Register, login, and a protected endpoint work in Postman |
| 5 | Application CRUD, DTOs, validation, GlobalExceptionHandler | All CRUD endpoints match api-design.md |
| 6 | Status changes and history | Valid and invalid transitions behave as specified |
| 7 | Search, filter, sort, pagination | Query parameters work together |
| 8 | Dashboard summary | Counts match the data |
| 9 | Unit tests and Swagger UI | Tests pass; Swagger documents every endpoint |
| 10 | Dockerfile and Docker Compose | `docker compose up` runs the backend with MySQL |

Then the React frontend, then deployment.

## Current status

Backend steps 1–10 are complete, plus the profile endpoints (`PUT /api/users/me`, `PUT /api/users/me/password`). Every endpoint in `api-design.md` is built. 46 unit tests pass (`StatusTransitionPolicyTest`, `JobApplicationServiceTest`, `UserServiceTest`).

Next: the React frontend.

Notes from the backend build:
- Main class is `com.trajectory.TrajectoryProjectApplication`; group ID `com.trajectory`.
- JWT: `JwtService` issues HS256 tokens; `JwtConfig` provides the `JwtEncoder` and `JwtDecoder`; Spring Security's resource server validates tokens. No hand-written filter. `JsonAuthenticationEntryPoint` returns the standard 401 JSON.
- Errors: `ApiException` subclasses carry an `ErrorCode`; `GlobalExceptionHandler` builds `ErrorResponse`. `METHOD_NOT_ALLOWED` (405) was added beyond the original design.
- Boot 4 / Hibernate 7 specifics: enum columns need `@JdbcTypeCode(SqlTypes.VARCHAR)` to validate against VARCHAR; Jackson 3 lives in `tools.jackson` (annotations still in `com.fasterxml.jackson.annotation`); starters are `spring-boot-starter-webmvc`, `spring-boot-starter-security-oauth2-resource-server`, per-feature `*-test` starters.
- `TrajectoryProjectApplicationTests.contextLoads` needs a real MySQL and the env vars; run unit tests with `-Dtest=...` when those aren't set.
- Local run: IntelliJ with env vars in the run configuration and the Windows `MySQL91` service started. Docker run: `docker compose up` from the repo root with a root `.env` (see `.env.example`); Docker MySQL is on host port 3307. Only one of the two can use port 8080 at a time.
- PowerShell: wrap secret values in single quotes (`$` inside double quotes is a variable). Avoid `$` in `.env` values too (Docker Compose treats it the same way).
- `JAVA_HOME` must point to the Java 25 JDK (it once pointed to Java 17 and broke the Maven build).
- IntelliJ in use is 2025.2.2. Its Maven sync failed with "Unable to create injector" (Guice) on the Maven 3.10.0 wrapper; reopening the project from `pom.xml` fixed it. If it returns, set Maven home to Bundled or pin the wrapper to Maven 3.9.16.
- Docker Desktop runs on WSL 2 (Virtual Machine Platform had to be enabled).
- The repo lives in OneDrive. OneDrive once corrupted `.git` and locks `target/`; moving the repo outside OneDrive would avoid this.
