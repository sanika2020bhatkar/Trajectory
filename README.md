# Trajectory

A job application tracker built with Spring Boot, React and MySQL.

Log every job you apply for, move each application through its stages as you hear back, and see your whole job search on one dashboard.

> **Status:** v1.0 is complete and deployed (Render, with a TiDB Cloud database). It also runs locally with one `docker compose up`. Next: v1.1, resumes with versions on every application.

## Features

- **Accounts:** register and log in with JWT authentication. Passwords are stored as BCrypt hashes. Users can edit their name and change their password.
- **Applications:** create, view, edit and delete job applications, with company, title, job URL, location, work mode, source, employment type, date and notes.
- **Status pipeline:** move applications through *Saved → Applied → In Progress → Interview → Offer Received → Hired*, or *Not Selected* / *Withdrawn*. Only valid moves are offered, and every change is recorded in a history timeline.
- **Search and filters:** search by company or job title, filter by one or more statuses, sort by date, and page through results. Filters live in the URL, so refresh, the back button and shared links keep them.
- **Dashboard:** your pipeline drawn as a route, with counts per stage, totals, a status chart and recently updated applications.
- **Duplicate warning:** creating a second active application for the same job at the same company asks for confirmation first.
- **Light, dark and system themes**, remembered in the browser, and a layout that works down to phone width.
- **Privacy:** every query is scoped to the logged-in user. Another user's data returns `404`, so its existence is never revealed.

## Roadmap

- **v1.1:** resumes with versions (v1, v2, …), a resume version on every application, side-by-side PDF preview, a separate Security page
- **v1.2:** auto-fill the application form from a job link or pasted job description
- **v1.3:** My Details, a toolkit for application forms (contact details, certifications, projects, experience) with copy buttons

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Java 25, Spring Boot 4, Spring Web MVC, Spring Data JPA (Hibernate 7), Bean Validation |
| Security | Spring Security, JWT (HS256), BCrypt, CORS |
| Database | MySQL 8 (TiDB Cloud in production), Flyway migrations |
| API docs | springdoc-openapi (Swagger UI) |
| Testing | JUnit 5, Mockito, AssertJ |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, React Hook Form |
| DevOps | Docker (multi-stage builds), Docker Compose, Nginx, Render |

## Architecture

```mermaid
flowchart LR
  browser([Browser]) --> fe
  subgraph FE[React frontend]
    fe[Pages and components<br/>React Router, React Hook Form]
  end
  fe -->|REST + JSON, Bearer JWT| sec
  subgraph BE[Spring Boot backend]
    sec[Spring Security<br/>JWT validation, CORS] --> ctrl[Controllers<br/>DTOs + validation]
    ctrl --> svc[Services<br/>business rules, transactions]
    svc --> repo[Repositories<br/>Spring Data JPA]
  end
  repo --> db[(MySQL)]
  fly[Flyway] -.->|migrations on startup| db
```

- Layered backend: controller → service → repository, in feature-based packages (`auth`, `user`, `application`, `history`, `dashboard`, `common`).
- Controllers only return DTOs, never entities.
- All status rules live in one class, `StatusTransitionPolicy`, which is unit tested for every allowed and disallowed move. The frontend only offers the moves the API says are allowed.
- Every error uses one JSON shape with a machine-readable `code`, built by a single `GlobalExceptionHandler`. The frontend shows field errors under the matching input.
- "Today" for date rules comes from an injected `Clock` in the `Asia/Kolkata` time zone, so dates are judged consistently whatever the server's time zone.

More detail in the [architecture document](documentation/architecture.md).

## Run it with Docker

You only need [Docker Desktop](https://www.docker.com/products/docker-desktop/). No Java, Node or MySQL install is required.

1. Clone the repository.
2. Copy `.env.example` to `.env` in the repository root and fill in your own values (use letters, numbers and `-`, and at least 32 characters for `JWT_SECRET`).
3. From the repository root, run:

   ```bash
   docker compose up --build
   ```

4. Once the `frontend-1` lines appear, open:
    - The app: <http://localhost:5173>
    - Swagger UI: <http://localhost:8080/swagger-ui.html>
    - API health: <http://localhost:8080/actuator/health>

Compose starts MySQL first, then the backend once MySQL is healthy, then the frontend once the backend is healthy. Flyway creates the tables automatically. Nginx serves the built React app and forwards `/api` requests to the backend, so the browser only talks to one address. Data is kept in a Docker volume between restarts (`docker compose down -v` deletes it).

## Run it locally (for development)

### Backend

Requirements: Java 25, MySQL 8 or later, and a database and user called `trajectory`.

Set these environment variables (see [`trajectory-project/.env.example`](trajectory-project/.env.example)):

| Variable | Example |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/trajectory` |
| `DB_USERNAME` | `trajectory` |
| `DB_PASSWORD` | your database password |
| `JWT_SECRET` | a random value of at least 32 characters |
| `JWT_EXPIRATION_MINUTES` | `60` (optional) |
| `CORS_ALLOWED_ORIGIN` | `http://localhost:5173` (optional) |
| `APP_TIMEZONE` | `Asia/Kolkata` (optional) |

Then, from `trajectory-project`:

```bash
./mvnw spring-boot:run
```

(On Windows, use `.\mvnw.cmd` instead of `./mvnw`.)

### Frontend

Requirements: Node.js 24. With the backend running on port 8080, from `trajectory-frontend`:

```bash
npm install
npm run dev
```

Then open <http://localhost:5173>. The API address comes from `VITE_API_BASE_URL` in `trajectory-frontend/.env.development`.

Docker and the local setup both use ports 8080 and 5173, so run one or the other.

## Try the API

1. In Swagger UI, call `POST /api/auth/register`, then `POST /api/auth/login`.
2. Copy the `accessToken`, click **Authorize** and paste it.
3. Try `POST /api/applications`, `PATCH /api/applications/{id}/status` and `GET /api/dashboard/summary`.

Every endpoint, request and error code is described in the [API design](documentation/api-design.md).

## Tests

From `trajectory-project`:

```bash
./mvnw test -Dtest="StatusTransitionPolicyTest,JobApplicationServiceTest,UserServiceTest"
```

These unit tests need no database. They cover every row of the status transition table, the date rules (including the time zone), duplicate detection, ownership checks and password changes. Running `./mvnw test` with no filter also runs a Spring context test that needs a running MySQL and the environment variables above.

## Project structure

```
trajectory-project/     Spring Boot backend (Dockerfile included)
trajectory-frontend/    React frontend (Dockerfile and Nginx config included)
documentation/          Requirements, database, API and architecture design
docker-compose.yml      MySQL + backend + frontend
.env.example            Values Docker Compose needs
```

## Design documents

- [Software Requirements Specification](documentation/SRS.md)
- [Database Design](documentation/database-design.md)
- [API Design](documentation/api-design.md)
- [System Architecture](documentation/architecture.md)
