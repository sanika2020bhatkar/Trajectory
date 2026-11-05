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

- Backend: Java 25, Spring Boot, Spring Web, Spring Data JPA, Spring Security, Bean Validation, Flyway, MySQL, JWT, BCrypt, springdoc-openapi, Actuator, JUnit 5 + Mockito, Maven (wrapper)
- Frontend (later): React, TypeScript, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts

## Repository layout

```
trajectory-backend/     Spring Boot app (created in step 1)
trajectory-frontend/    React app (after the backend)
documentation/          Design docs and the Postman collection
```

## Key rules from the design

- Schema changes only through Flyway migrations in `trajectory-backend/src/main/resources/db/migration/`. `spring.jpa.hibernate.ddl-auto=validate`. Never edit a migration that has already run.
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

Planning, design and step 0 (environment setup) are complete. Next: step 1.

Decided for step 1:
- Create the project with IntelliJ's Spring Boot generator, inside the repo root.
- Maven, Java 25, Jar, Properties, Spring Boot 4.1.2 (3.5 is out of open-source support).
- Group and package name: `com.trajectory`.
- Folder/artifact name: `trajectory-backend` was suggested; Sanika may prefer `trajectory-project`. Confirm with her, then update the docs to match.
- Dependencies: Spring Web, Spring Data JPA, MySQL Driver, Flyway Migration, Validation, Spring Boot Actuator. Spring Security is added in step 4. No Lombok: use Java records for DTOs.
- Spring Boot 4 renamed some starters and moved to Jackson 3 and Hibernate 7. Point out differences from older 3.x tutorials when they come up.
