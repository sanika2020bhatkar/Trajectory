# Trajectory – API Design

| Item | Detail |
|---|---|
| Product | Trajectory |
| Document | REST API Design |
| Version | 1.0 (Draft) |
| Author | Sanika Bhatkar |
| Date | 5 November 2026 |
| Status | For review |
| Related | `SRS.md`, `database-design.md` |

---

## 1. Overview

This document defines every REST endpoint in Trajectory v1: its URL, method, request, response and errors. It is the contract between the React frontend and the Spring Boot backend. Swagger UI (NFR-13) will be generated from the code and must match this document.

### 1.1 Endpoint summary

| # | Method | Endpoint | Auth | Purpose | SRS |
|---|---|---|---|---|---|
| 1 | GET | `/actuator/health` | No | Health check | FR-AUTH-05 |
| 2 | POST | `/api/auth/register` | No | Register a new user | FR-AUTH-01–03 |
| 3 | POST | `/api/auth/login` | No | Log in and get a JWT | FR-AUTH-04 |
| 4 | GET | `/api/users/me` | Yes | Get own profile | FR-AUTH-07 |
| 5 | PUT | `/api/users/me` | Yes | Update own profile | FR-AUTH-07 |
| 6 | PUT | `/api/users/me/password` | Yes | Change password | FR-AUTH-08 |
| 7 | GET | `/api/applications` | Yes | List, search, filter, sort, paginate | FR-APP-02, 06–09 |
| 8 | POST | `/api/applications` | Yes | Create an application | FR-APP-01, 11, FR-STS-04 |
| 9 | GET | `/api/applications/{id}` | Yes | Get application details | FR-APP-03 |
| 10 | PUT | `/api/applications/{id}` | Yes | Edit non-status fields | FR-APP-04 |
| 11 | DELETE | `/api/applications/{id}` | Yes | Delete an application | FR-APP-05 |
| 12 | PATCH | `/api/applications/{id}/status` | Yes | Change status | FR-STS-01–03 |
| 13 | GET | `/api/applications/{id}/history` | Yes | Get activity history | FR-STS-05 |
| 14 | GET | `/api/dashboard/summary` | Yes | Dashboard counts, chart and recent list | FR-DSH-01–04 |
| 15 | GET | `/api/resumes` | Yes | List resumes with their versions | FR-RES-04 |
| 16 | POST | `/api/resumes` | Yes | Create a resume with its first version (multipart) | FR-RES-02 |
| 17 | PUT | `/api/resumes/{id}` | Yes | Rename a resume | FR-RES-06 |
| 18 | DELETE | `/api/resumes/{id}` | Yes | Delete a resume and all its versions | FR-RES-07 |
| 19 | POST | `/api/resumes/{id}/versions` | Yes | Upload a new version (multipart) | FR-RES-03 |
| 20 | DELETE | `/api/resumes/{id}/versions/{versionId}` | Yes | Delete one version | FR-RES-07 |
| 21 | GET | `/api/resumes/{id}/versions/{versionId}/file` | Yes | The PDF, for preview or download | FR-RES-05 |
| 22 | GET | `/api/applications/locations` | Yes | The user's own past locations, for suggestions (v1.3) | FR-APP-12 |
| 23 | GET | `/api/details/quick` | Yes | List quick details in the user's order (v1.5) | FR-DET-02 |
| 24 | POST | `/api/details/quick` | Yes | Add a quick detail | FR-DET-02 |
| 25 | PUT | `/api/details/quick/{id}` | Yes | Edit a quick detail | FR-DET-02 |
| 26 | DELETE | `/api/details/quick/{id}` | Yes | Delete a quick detail | FR-DET-02 |
| 27 | PUT | `/api/details/quick/order` | Yes | Save a new order | FR-DET-02 |
| 28 | GET | `/api/details/certifications` | Yes | List certifications | FR-DET-03, 05 |
| 29 | POST | `/api/details/certifications` | Yes | Add a certification | FR-DET-03 |
| 30 | PUT | `/api/details/certifications/{id}` | Yes | Edit a certification | FR-DET-03 |
| 31 | DELETE | `/api/details/certifications/{id}` | Yes | Delete a certification and its file | FR-DET-03 |
| 32 | PUT | `/api/details/certifications/{id}/file` | Yes | Attach or replace its file (multipart) | FR-DET-04 |
| 33 | DELETE | `/api/details/certifications/{id}/file` | Yes | Remove its file | FR-DET-04 |
| 34 | GET | `/api/details/certifications/{id}/file` | Yes | The file, for preview or download | FR-DET-04 |
| 35 | GET | `/api/details/projects` | Yes | List projects | FR-DET-06 |
| 36 | POST | `/api/details/projects` | Yes | Add a project | FR-DET-06 |
| 37 | PUT | `/api/details/projects/{id}` | Yes | Edit a project | FR-DET-06 |
| 38 | DELETE | `/api/details/projects/{id}` | Yes | Delete a project | FR-DET-06 |
| 39 | GET | `/api/details/experience` | Yes | List experience entries | FR-DET-07 |
| 40 | POST | `/api/details/experience` | Yes | Add an experience entry | FR-DET-07 |
| 41 | PUT | `/api/details/experience/{id}` | Yes | Edit an experience entry | FR-DET-07 |
| 42 | DELETE | `/api/details/experience/{id}` | Yes | Delete an experience entry | FR-DET-07 |
| 43 | GET | `/api/details/education` | Yes | List education entries | FR-DET-10 |
| 44 | POST | `/api/details/education` | Yes | Add an education entry | FR-DET-10 |
| 45 | PUT | `/api/details/education/{id}` | Yes | Edit an education entry | FR-DET-10 |
| 46 | DELETE | `/api/details/education/{id}` | Yes | Delete an education entry | FR-DET-10 |
| 47 | PATCH | `/api/applications/{id}/follow-up` | Yes | Set, move or clear the follow-up date (v1.6) | FR-APP-14, FR-DSH-07 |

Logout (FR-AUTH-06) has no endpoint. The frontend deletes the stored token.

---

## 2. Conventions

### 2.1 General

| Topic | Convention |
|---|---|
| Base path | All application endpoints start with `/api` |
| Format | JSON request and response bodies, `Content-Type: application/json` |
| Field names | camelCase (`companyName`, `applicationDate`) |
| Enum values | UPPER_SNAKE_CASE strings (`IN_PROGRESS`, `COMPANY_WEBSITE`). The frontend maps them to display labels. |
| Dates | `yyyy-MM-dd` (e.g. `2026-11-05`) |
| Months | `yyyy-MM` (e.g. `2026-03`), for project and experience dates (v1.5, BR-21) |
| Timestamps | ISO 8601 in UTC (e.g. `2026-11-05T05:39:24Z`) |
| "Today" | Every "today" check (BR-03, BR-04) uses the `app.timezone` setting, default `Asia/Kolkata`, not the server's UTC clock |
| IDs | Numbers (JSON `number`, Java `Long`) |
| Empty optional fields | Returned as `null`, not omitted |
| Strings | Trimmed by the backend before validation and saving |

### 2.2 Authentication

Protected endpoints need this header:

```
Authorization: Bearer <accessToken>
```

The token is a JWT signed with HS256. It holds only the user ID (`sub`) and email, and expires after 60 minutes (NFR-02).

| Situation | Response |
|---|---|
| Header missing, token invalid or expired | `401 Unauthorized` |
| Resource belongs to another user | `404 Not Found` (NFR-01) |

When the frontend gets a `401` from any protected endpoint, it deletes the token and redirects to Login.

### 2.3 HTTP status codes

| Code | Used when |
|---|---|
| `200 OK` | Successful read or update that returns a body |
| `201 Created` | Resource created. A `Location` header points to it. |
| `204 No Content` | Successful request with no body (delete, password change) |
| `400 Bad Request` | Validation failed or the request is malformed |
| `401 Unauthorized` | Not logged in, bad token, or wrong login credentials |
| `404 Not Found` | Resource doesn't exist or isn't the user's |
| `405 Method Not Allowed` | The URL exists but not for that HTTP method (e.g. `GET /api/auth/login`) |
| `409 Conflict` | Duplicate email, possible duplicate application, invalid status transition, or a resume or My Details limit reached |
| `413 Payload Too Large` | Uploaded file is over the size limit |
| `415 Unsupported Media Type` | Uploaded file is not an accepted type |
| `500 Internal Server Error` | Unexpected server error. No stack trace or internal details are returned. |

`403 Forbidden` is not used in v1. There is only one user role, and ownership failures return `404`.

### 2.4 Error response

Every error uses the same structure (NFR-06):

```json
{
  "timestamp": "2026-11-05T05:39:24Z",
  "status": 400,
  "error": "Bad Request",
  "code": "VALIDATION_FAILED",
  "message": "One or more fields are invalid.",
  "path": "/api/applications",
  "fieldErrors": [
    { "field": "companyName", "message": "Company name is required." },
    { "field": "jobUrl", "message": "Must be a valid http or https URL." }
  ]
}
```

| Field | Meaning |
|---|---|
| `timestamp` | When the error happened |
| `status` | HTTP status code |
| `error` | HTTP status text |
| `code` | Machine-readable error code (see 2.5). The frontend uses this, not `message`, to decide what to do. |
| `message` | Human-readable message, safe to show to the user |
| `path` | Request path |
| `fieldErrors` | Field-level validation errors. Empty array when not a validation error. |

### 2.5 Error codes

| Code | Status | When |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Bean Validation or a business rule on input failed (e.g. BR-03, BR-04) |
| `MALFORMED_REQUEST` | 400 | Body isn't valid JSON, or an enum/date value can't be parsed |
| `INVALID_QUERY_PARAMETER` | 400 | Bad sort field, page size out of range, etc. |
| `INVALID_CURRENT_PASSWORD` | 400 | Current password is wrong when changing password |
| `UNAUTHORIZED` | 401 | Missing, invalid or expired token |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password at login |
| `NOT_FOUND` | 404 | Resource doesn't exist or belongs to another user |
| `METHOD_NOT_ALLOWED` | 405 | Wrong HTTP method for an existing URL |
| `EMAIL_ALREADY_EXISTS` | 409 | Registering with an email that's already in use (BR-02) |
| `POSSIBLE_DUPLICATE` | 409 | Creating an application that looks like an existing one (BR-06) |
| `INVALID_STATUS_TRANSITION` | 409 | Status change not allowed by SRS 9.2 (BR-05, BR-07) |
| `RESUME_LIMIT_REACHED` | 409 | 10 resumes, or 10 versions of one resume, already exist (BR-10) |
| `MY_DETAILS_LIMIT_REACHED` | 409 | 50 items already exist in that My Details section (BR-16) |
| `FILE_TOO_LARGE` | 413 | Uploaded file is over 2 MB (BR-11) |
| `UNSUPPORTED_FILE_TYPE` | 415 | Uploaded file is not an accepted type: a PDF for resumes (BR-11); a PDF, JPG or PNG for certificates (BR-17) |
| `INTERNAL_ERROR` | 500 | Anything unexpected |

### 2.6 Pagination

List endpoints use Spring Data's `Pageable` parameters:

| Parameter | Default | Rules |
|---|---|---|
| `page` | `0` | Zero-based page number, ≥ 0 |
| `size` | `10` | 1–50 (FR-APP-09) |
| `sort` | `updatedAt,desc` | `field,direction`. Allowed fields are listed per endpoint. |

Paginated response shape:

```json
{
  "content": [ ],
  "page": 0,
  "size": 10,
  "totalElements": 42,
  "totalPages": 5,
  "first": true,
  "last": false
}
```

The backend maps Spring's `Page` to this shape instead of returning `Page` directly, so the JSON stays stable across Spring versions.

---

## 3. Data Shapes

Data shapes are DTOs. Entities are never returned directly (NFR-11).

### 3.1 `UserResponse`

```json
{
  "id": 1,
  "fullName": "Sanika Bhatkar",
  "email": "sanika@example.com",
  "createdAt": "2026-11-05T05:39:24Z"
}
```

### 3.2 `ApplicationSummary` (list items)

```json
{
  "id": 12,
  "companyName": "Acme Corp",
  "jobTitle": "Java Developer",
  "location": "Pune",
  "workMode": "HYBRID",
  "jobSource": "LINKEDIN",
  "status": "INTERVIEW",
  "applicationDate": "2026-10-28",
  "followUpDate": "2026-11-11",
  "noResponse": false,
  "updatedAt": "2026-11-04T10:15:00Z"
}
```

`followUpDate` is the day to check back, or `null` (v1.6, FR-APP-14). `noResponse` is `true` when the status is `APPLIED` and the application date is 21 or more days before today (BR-23). It is calculated on every read and never stored.

### 3.3 `ApplicationDetail`

```json
{
  "id": 12,
  "companyName": "Acme Corp",
  "jobTitle": "Java Developer",
  "jobDescription": "We are looking for...",
  "jobUrl": "https://careers.acme.com/jobs/123",
  "location": "Pune",
  "workMode": "HYBRID",
  "jobSource": "LINKEDIN",
  "jobSourceOther": null,
  "employmentType": "FULL_TIME",
  "applicationDate": "2026-10-28",
  "followUpDate": "2026-11-11",
  "noResponse": false,
  "status": "INTERVIEW",
  "allowedNextStatuses": ["OFFER_RECEIVED", "NOT_SELECTED", "WITHDRAWN"],
  "notes": "Referred by a college senior.",
  "resume": {
    "resumeId": 2,
    "resumeName": "Tech Resume",
    "versionId": 7,
    "versionNumber": 3,
    "originalFilename": "Sanika_Bhatkar_Tech_v3.pdf"
  },
  "createdAt": "2026-10-28T09:00:00Z",
  "updatedAt": "2026-11-04T10:15:00Z"
}
```

`resume` is the linked resume version, or `null` (none chosen yet, or it was deleted - BR-14).

`followUpDate` and `noResponse` work as in 3.2 (v1.6).

`jobSourceOther` is the text typed for "Other" (for example "Alumni newsletter"), or `null`. It is only ever set when `jobSource` is `OTHER` (BR-15).

`allowedNextStatuses` comes from the transition table in SRS 9.2. The Change Status dialog shows only these options (UC-04). For terminal statuses it is an empty array, and the frontend hides the Change Status button.

### 3.4 `HistoryEntry`

```json
{
  "id": 31,
  "fromStatus": "APPLIED",
  "toStatus": "INTERVIEW",
  "note": "HR call scheduled for round 1.",
  "changedAt": "2026-11-04T10:15:00Z"
}
```

`fromStatus` is `null` for the entry created with the application.

### 3.5 Enum values

| Enum | Values |
|---|---|
| `ApplicationStatus` | `SAVED`, `APPLIED`, `IN_PROGRESS`, `INTERVIEW`, `OFFER_RECEIVED`, `HIRED`, `NOT_SELECTED`, `WITHDRAWN` |
| `WorkMode` | `ONSITE`, `HYBRID`, `REMOTE` |
| `JobSource` | `LINKEDIN`, `NAUKRI`, `INDEED`, `INTERNSHALA`, `GLASSDOOR`, `WELLFOUND`, `INSTAHYRE`, `FOUNDIT`, `CUTSHORT`, `COMPANY_WEBSITE`, `REFERRAL`, `RECRUITER`, `CAMPUS_PLACEMENT`, `JOB_FAIR`, `HACKATHON`, `WHATSAPP_GROUP`, `TELEGRAM_GROUP`, `X_TWITTER`, `COMMUNITY`, `OTHER` |
| `EmploymentType` | `FULL_TIME`, `PART_TIME`, `INTERNSHIP`, `CONTRACT` |

---

## 4. Health

### 4.1 `GET /actuator/health`

Provided by Spring Boot Actuator. Used by Docker and the hosting platform to check the app is running. Only the `health` endpoint is exposed, and details are hidden.

**Auth:** None

**Response `200 OK`**
```json
{ "groups": ["liveness", "readiness"], "status": "UP" }
```
`groups` lists the liveness and readiness probes Spring Boot adds automatically. Clients only need `status`.

---

## 5. Authentication

### 5.1 `POST /api/auth/register`

Creates a new user account (UC-01).

**Auth:** None

**Request**
```json
{
  "fullName": "Sanika Bhatkar",
  "email": "Sanika@Example.com",
  "password": "Str0ngPass!",
  "confirmPassword": "Str0ngPass!"
}
```

| Field | Rules |
|---|---|
| `fullName` | Required, 1–100 characters |
| `email` | Required, valid email, max 255 characters. Saved in lowercase (BR-02). |
| `password` | Required, 8–72 characters, at least one letter and one number |
| `confirmPassword` | Required, must match `password` |

The 72-character maximum is because BCrypt ignores everything after 72 bytes.

**Response `201 Created`**: `UserResponse`. `Location: /api/users/me`.

No token is returned. The frontend redirects to Login with a success message (UC-01 step 5).

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Invalid fields or passwords don't match |
| 409 | `EMAIL_ALREADY_EXISTS` | Message: "An account with this email already exists." |

### 5.2 `POST /api/auth/login`

Checks credentials and returns a JWT (UC-02).

**Auth:** None

**Request**
```json
{
  "email": "sanika@example.com",
  "password": "Str0ngPass!"
}
```

**Response `200 OK`**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "id": 1,
    "fullName": "Sanika Bhatkar",
    "email": "sanika@example.com",
    "createdAt": "2026-11-05T05:39:24Z"
  }
}
```

`expiresIn` is in seconds. The email is lowercased before lookup.

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Email or password missing |
| 401 | `INVALID_CREDENTIALS` | Message: "Invalid email or password." Same message whether the email or the password is wrong. |

---

## 6. User Profile

### 6.1 `GET /api/users/me`

Returns the logged-in user's profile. The user comes from the token, so there is no ID in the URL.

**Response `200 OK`**: `UserResponse`

### 6.2 `PUT /api/users/me`

Updates the profile. Only the full name can change in v1. Email can't be changed.

**Request**
```json
{ "fullName": "Sanika S. Bhatkar" }
```

**Response `200 OK`**: updated `UserResponse`

**Errors:** `400 VALIDATION_FAILED`

### 6.3 `PUT /api/users/me/password`

Changes the password after confirming the current one (FR-AUTH-08).

**Request**
```json
{
  "currentPassword": "Str0ngPass!",
  "newPassword": "N3wStr0ngPass!",
  "confirmNewPassword": "N3wStr0ngPass!"
}
```

`newPassword` follows the same rules as registration and must differ from `currentPassword`.

**Response `204 No Content`**

The current token stays valid until it expires.

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Rules not met or new passwords don't match |
| 400 | `INVALID_CURRENT_PASSWORD` | Current password is wrong |

A wrong current password returns `400`, not `401`, so the frontend doesn't treat it as an expired session and log the user out.

---

## 7. Job Applications

Every endpoint in this section only reads or changes the logged-in user's own applications (BR-01). Every query filters by the user ID from the token.

### 7.1 `GET /api/applications`

Lists the user's applications with search, filter, sort and pagination (UC-05).

**Query parameters**

| Parameter | Example | Rules |
|---|---|---|
| `search` | `acme` | Optional. Partial, case-insensitive match on company name or job title (FR-APP-06). Trimmed; blank means no search. |
| `status` | `status=APPLIED&status=INTERVIEW` | Optional, repeatable. Matches any of the given statuses (FR-APP-07). |
| `page` | `0` | See 2.6 |
| `size` | `10` | See 2.6 |
| `sort` | `applicationDate,desc` | Allowed fields: `updatedAt`, `applicationDate`. Default `updatedAt,desc` (FR-APP-08). |

All filters combine with AND. Multiple statuses combine with OR.

**Example**
```
GET /api/applications?search=java&status=APPLIED&status=INTERVIEW&page=0&size=10&sort=applicationDate,desc
```

**Response `200 OK`**: paginated `ApplicationSummary` list (2.6)

When nothing matches, `content` is an empty array and `totalElements` is `0`. The frontend shows "No applications match your filters".

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `INVALID_QUERY_PARAMETER` | Unknown sort field, size outside 1–50, unknown status value |

### 7.2 `POST /api/applications`

Creates an application and its first history entry in one transaction (UC-03, FR-STS-04).

**Query parameters**

| Parameter | Default | Meaning |
|---|---|---|
| `allowDuplicate` | `false` | Set to `true` to save even if a possible duplicate exists (BR-06) |

**Request**
```json
{
  "companyName": "Acme Corp",
  "jobTitle": "Java Developer",
  "jobDescription": "We are looking for...",
  "jobUrl": "https://careers.acme.com/jobs/123",
  "location": "Pune",
  "workMode": "HYBRID",
  "jobSource": "LINKEDIN",
  "jobSourceOther": null,
  "employmentType": "FULL_TIME",
  "applicationDate": "2026-10-28",
  "status": "APPLIED",
  "notes": "Referred by a college senior.",
  "resumeVersionId": 7,
  "followUpDate": "2026-11-11"
}
```

| Field | Rules |
|---|---|
| `companyName` | Required, 1–150 characters |
| `jobTitle` | Required, 1–150 characters |
| `jobDescription` | Optional, max 20,000 characters |
| `jobUrl` | Optional, valid `http`/`https` URL, max 2,048 characters |
| `location` | Optional, max 150 characters |
| `workMode`, `jobSource`, `employmentType` | Optional, must be a value from 3.5 |
| `jobSourceOther` | Optional, max 100 characters. Saved only when `jobSource` is `OTHER`; otherwise stored as `null` (BR-15). Blank text is stored as `null`. |
| `applicationDate` | Required unless `status` is `SAVED` (BR-03). Can't be in the future (BR-04). |
| `status` | Optional, defaults to `APPLIED`. Any status is allowed, so users can log applications that are already in progress or finished. |
| `notes` | Optional, max 5,000 characters |
| `resumeVersionId` | Required unless `status` is `SAVED` (BR-12). Must be one of the user's resume versions. |
| `followUpDate` | Optional, any valid date (v1.6, FR-APP-14). `null` or left out means no follow-up. |

**Duplicate check (BR-06):** if `allowDuplicate` is `false` and the user has another application in a non-terminal status with the same company name and job title (trimmed, case-insensitive), the request returns `409 POSSIBLE_DUPLICATE` and nothing is saved. The frontend shows a warning. If the user clicks "Save anyway", it sends the same request again with `?allowDuplicate=true`.

**Response `201 Created`**: `ApplicationDetail`. `Location: /api/applications/{id}`.

The history entry created with the application has `fromStatus: null` and `toStatus` set to the starting status.

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Field rules, BR-03, BR-04 or BR-12 broken (a missing, unknown or another user's `resumeVersionId` is reported on that field) |
| 400 | `MALFORMED_REQUEST` | Invalid enum value or date format |
| 409 | `POSSIBLE_DUPLICATE` | Message: "You already have an active application for Java Developer at Acme Corp." |

### 7.3 `GET /api/applications/{id}`

Returns one application's full details (FR-APP-03).

**Response `200 OK`**: `ApplicationDetail`

**Errors:** `404 NOT_FOUND`

### 7.4 `PUT /api/applications/{id}`

Edits every field except status (FR-APP-04). Status changes only go through 7.6.

**Request:** same as 7.2 without `status`. If the body contains `status`, it is ignored.

This is a full replacement: optional fields left out of the request are set to `null`, including `followUpDate`. The frontend always sends the whole form.

**Rules**
- `applicationDate` is still required unless the current status is `SAVED` (BR-03), and can't be in the future (BR-04).
- `resumeVersionId` is required unless the current status is `SAVED` (BR-12). An application whose version was deleted (BR-14) must get a new one when edited.
- No duplicate check on edit. BR-06 applies only to creation.

**Response `200 OK`**: updated `ApplicationDetail`

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Field rules, BR-03, BR-04 or BR-12 broken |
| 404 | `NOT_FOUND` | Doesn't exist or isn't the user's |

### 7.5 `DELETE /api/applications/{id}`

Permanently deletes the application. Its history entries are deleted by the database cascade (BR-08). The confirmation dialog is handled in the frontend (UC-06).

**Response `204 No Content`**

**Errors:** `404 NOT_FOUND`

### 7.6 `PATCH /api/applications/{id}/status`

Changes the status and records a history entry in one transaction (UC-04, NFR-09).

**Request**
```json
{
  "status": "INTERVIEW",
  "note": "HR call scheduled for round 1.",
  "applicationDate": null,
  "resumeVersionId": null
}
```

| Field | Rules |
|---|---|
| `status` | Required. Must be allowed from the current status (SRS 9.2). |
| `note` | Optional, max 500 characters. Saved on the history entry. |
| `applicationDate` | Optional. Used only when moving `SAVED` → `APPLIED`. If it's left out and the application has no date, the backend sets it to today (BR-03). Can't be in the future. Ignored for every other transition. |
| `resumeVersionId` | Required when moving `SAVED` → `APPLIED` and the application has no resume version (FR-RES-11, BR-12). Ignored otherwise. |

**Response `200 OK`**: updated `ApplicationDetail`, with the new `status` and `allowedNextStatuses`

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Missing status, note too long, future date, missing or invalid `resumeVersionId` |
| 404 | `NOT_FOUND` | Doesn't exist or isn't the user's |
| 409 | `INVALID_STATUS_TRANSITION` | Not allowed by SRS 9.2, including changing a terminal status (BR-07) or "changing" to the same status. Message: "Cannot change status from Applied to Hired." |

### 7.7 `GET /api/applications/{id}/history`

Returns the application's activity history, oldest first (FR-STS-05). There are no endpoints to edit or delete history (FR-STS-06, BR-09).

**Response `200 OK`**
```json
[
  { "id": 30, "fromStatus": null, "toStatus": "APPLIED", "note": null, "changedAt": "2026-10-28T09:00:00Z" },
  { "id": 31, "fromStatus": "APPLIED", "toStatus": "INTERVIEW", "note": "HR call scheduled for round 1.", "changedAt": "2026-11-04T10:15:00Z" }
]
```

Not paginated. One application has only a few entries.

**Errors:** `404 NOT_FOUND`

---

### 7.8 `GET /api/applications/locations`

The locations the user has typed on their own applications, for the location suggestions on the form (FR-APP-12). The frontend adds its built-in list of Indian cities and "Remote" after these.

**Response `200 OK`**
```json
["Pune", "Bengaluru", "Remote"]
```

- Only the logged-in user's applications (BR-01).
- Trimmed; blank values left out; one entry per place, ignoring letter case (the most recently used spelling wins).
- Most recently used first, at most 20.

### 7.9 `PATCH /api/applications/{id}/follow-up`

Sets, moves or clears the follow-up date without sending the whole form (v1.6, FR-APP-14). The dashboard's "Done" sends `null`, and "Remind in a week" sends the date 7 days from today. No history entry is added (BR-22).

**Request**
```json
{ "followUpDate": "2026-11-18" }
```

| Field | Rules |
|---|---|
| `followUpDate` | Any valid date, or `null` to clear it |

**Response `200 OK`**: updated `ApplicationDetail`

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `MALFORMED_REQUEST` | Body isn't valid JSON, or the date can't be parsed (e.g. `2026-02-30`) |
| 404 | `NOT_FOUND` | Doesn't exist or isn't the user's |

---

## 8. Dashboard

### 8.1 `GET /api/dashboard/summary`

Returns everything the dashboard needs in one call (FR-DSH-01–05).

**Response `200 OK`**
```json
{
  "counts": {
    "total": 24,
    "active": 15,
    "interviews": 3,
    "offers": 1,
    "closed": 8,
    "followUpsDue": 2
  },
  "statusDistribution": [
    { "status": "SAVED", "count": 2 },
    { "status": "APPLIED", "count": 8 },
    { "status": "IN_PROGRESS", "count": 1 },
    { "status": "INTERVIEW", "count": 3 },
    { "status": "OFFER_RECEIVED", "count": 1 },
    { "status": "HIRED", "count": 1 },
    { "status": "NOT_SELECTED", "count": 6 },
    { "status": "WITHDRAWN", "count": 2 }
  ],
  "recentApplications": [ ],
  "followUpsDue": [ ]
}
```

| Field | How it is calculated |
|---|---|
| `counts.total` | All the user's applications |
| `counts.active` | Non-terminal: `SAVED`, `APPLIED`, `IN_PROGRESS`, `INTERVIEW`, `OFFER_RECEIVED` |
| `counts.interviews` | Status is `INTERVIEW` |
| `counts.offers` | Status is `OFFER_RECEIVED` or `HIRED` (every hire started as an offer) |
| `counts.closed` | `NOT_SELECTED` + `WITHDRAWN` |
| `statusDistribution` | All 8 statuses in pipeline order, including those with a count of 0, so the chart is always complete |
| `recentApplications` | The 5 most recently updated applications, as `ApplicationSummary` (FR-DSH-04) |
| `counts.followUpsDue` | How many follow-ups are due in all (BR-22) (v1.6) |
| `followUpsDue` | Up to 10 due follow-ups as `ApplicationSummary`, oldest `followUpDate` first, then by `id` (FR-DSH-07) (v1.6) |

For a new user, all counts are `0` and `recentApplications` is empty. The frontend shows the "Add your first application" empty state when `counts.total` is `0` (FR-DSH-05).

The counts come from a single `GROUP BY status` query on the `idx_app_user_status` index, which keeps the response well within NFR-07.

---

## 9. Resumes

### 9.1 `ResumeResponse`

```json
{
  "id": 2,
  "name": "Tech Resume",
  "createdAt": "2026-10-02T08:00:00Z",
  "versions": [
    {
      "id": 7,
      "versionNumber": 3,
      "originalFilename": "Sanika_Bhatkar_Tech_v3.pdf",
      "sizeBytes": 184320,
      "uploadedAt": "2026-12-01T09:30:00Z",
      "applicationCount": 2
    }
  ]
}
```

`versions` is newest first. `applicationCount` is how many of the user's applications use that version.

### 9.2 `GET /api/resumes`

Array of `ResumeResponse`, most recently updated first (at most 10 resumes × 10 versions, so no pagination).

### 9.3 `POST /api/resumes`

`multipart/form-data`: `name` (1–100 characters) and `file` (PDF, at most 2 MB). Creates the resume with version 1.

**Response `201 Created`**: `ResumeResponse`.

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Missing name or file, or name too long |
| 409 | `RESUME_LIMIT_REACHED` | Message: "You can keep up to 10 resumes. Delete one to add another." |
| 413 | `FILE_TOO_LARGE` | Message: "The file is larger than 2 MB." |
| 415 | `UNSUPPORTED_FILE_TYPE` | Message: "Only PDF files are accepted." |

### 9.4 `POST /api/resumes/{id}/versions`

`multipart/form-data`: `file`. Adds the next version number (BR-13).

**Response `201 Created`**: the updated `ResumeResponse`.

**Errors:** as 9.3 (the limit message is "This resume already has 10 versions. Delete an old one to add another."), plus `404 NOT_FOUND`.

### 9.5 `GET /api/resumes/{id}/versions/{versionId}/file`

The PDF bytes, with `Content-Type: application/pdf` and `Content-Disposition: inline; filename="<originalFilename>"`. The frontend loads it with the user's token and shows it in a preview frame, opens it in a new tab, or saves it. `404 NOT_FOUND` if it isn't the user's.

### 9.6 `PUT /api/resumes/{id}`

Request: `{ "name": "Software Resume" }` (1–100 characters). Response `200 OK`: `ResumeResponse`. Errors: `400 VALIDATION_FAILED`, `404 NOT_FOUND`.

### 9.7 `DELETE /api/resumes/{id}/versions/{versionId}` and `DELETE /api/resumes/{id}`

Response `204 No Content`. Deleting the only version deletes the resume. Applications that used a deleted version get `resume: null` (BR-14). `404 NOT_FOUND` if it isn't the user's.

---

## 10. My Details (v1.5)

Every endpoint here works only on the logged-in user's own items; another user's item returns `404 NOT_FOUND` (BR-01). Each section holds at most 50 items (BR-16), so lists aren't paginated.

**Refused values (BR-20).** On every create and edit, the backend refuses government ID numbers and passwords with `400 VALIDATION_FAILED` and a field error, for example:

| Case | Field message |
|---|---|
| A quick detail label names a government ID or a password ("Aadhaar", "PAN", "Passport", "Voter ID", "Driving licence", "Password") | "Government ID numbers and passwords can't be saved in My Details." |
| Any text value looks like an Aadhaar number (12 digits, alone or in groups of 4, with a valid Aadhaar check digit) | "This looks like an Aadhaar number. Government ID numbers can't be saved in My Details." |
| Any text value looks like a PAN (e.g. `ABCPE1234F`) | "This looks like a PAN. Government ID numbers can't be saved in My Details." |

**Limit reached.** A create beyond 50 returns `409 MY_DETAILS_LIMIT_REACHED`, e.g. "You can keep up to 50 certifications. Delete one to add another."

### 10.1 Quick details

`QuickDetailResponse`:
```json
{ "id": 4, "label": "LinkedIn", "value": "https://www.linkedin.com/in/example", "position": 2 }
```

| Endpoint | Request | Response |
|---|---|---|
| `GET /api/details/quick` | | `200`: array, by `position` |
| `POST /api/details/quick` | `{ "label": "LinkedIn", "value": "https://…" }` | `201`: `QuickDetailResponse`, added at the end (BR-19) |
| `PUT /api/details/quick/{id}` | Same as POST | `200`: `QuickDetailResponse` |
| `DELETE /api/details/quick/{id}` | | `204`. Later items move up one place. |
| `PUT /api/details/quick/order` | `{ "ids": [7, 4, 9] }`: every one of the user's quick detail IDs, once each, in the new order | `200`: the array in the new order. `400 VALIDATION_FAILED` if the list is missing an ID, repeats one, or has another user's ID. |

Rules: `label` 1–60 characters, `value` 1–2,000 (SRS 6.7.1).

### 10.2 Certifications

`CertificationResponse`:
```json
{
  "id": 3,
  "name": "AWS Certified Cloud Practitioner",
  "provider": "Amazon Web Services",
  "credentialId": "ABC123XYZ",
  "credentialUrl": "https://www.credly.com/badges/…",
  "issueDate": "2026-03-10",
  "expiryDate": "2029-03-10",
  "expiryStatus": "ACTIVE",
  "file": { "originalFilename": "aws-ccp.pdf", "contentType": "application/pdf", "sizeBytes": 184320, "uploadedAt": "2026-12-13T09:30:00Z" },
  "createdAt": "2026-12-13T09:29:00Z",
  "updatedAt": "2026-12-13T09:30:00Z"
}
```

| Field | Meaning |
|---|---|
| `expiryStatus` | `EXPIRED`, `EXPIRES_SOON` (today up to 60 days ahead) or `ACTIVE` (BR-18); `null` when there is no expiry date |
| `file` | `null` when no file is attached |

| Endpoint | Request | Response |
|---|---|---|
| `GET /api/details/certifications` | | `200`: array, newest issue date first (no date last) |
| `POST /api/details/certifications` | JSON: `name`, `provider`, `credentialId`, `credentialUrl`, `issueDate`, `expiryDate` | `201`: `CertificationResponse` |
| `PUT /api/details/certifications/{id}` | Same as POST (the file is unchanged) | `200`: `CertificationResponse` |
| `DELETE /api/details/certifications/{id}` | | `204`; the file is deleted too |
| `PUT /api/details/certifications/{id}/file` | `multipart/form-data`: `file` (PDF, JPG or PNG, at most 2 MB, BR-17) | `200`: `CertificationResponse`. Replaces any earlier file. `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_FILE_TYPE` ("Only PDF, JPG and PNG files are accepted.") |
| `DELETE /api/details/certifications/{id}/file` | | `200`: `CertificationResponse` with `file: null` |
| `GET /api/details/certifications/{id}/file` | | The bytes, with the stored `Content-Type` and `Content-Disposition: inline; filename="…"`. `404` if there is no file. |

Rules: SRS 6.7.1. `expiryDate` before `issueDate`, or `issueDate` in the future, is `400 VALIDATION_FAILED`.

### 10.3 Projects

`ProjectResponse`:
```json
{
  "id": 5,
  "name": "Trajectory",
  "description": "A job application tracker…",
  "technologies": "Java, Spring Boot, React, MySQL",
  "projectUrl": "https://example.onrender.com",
  "sourceUrl": "https://github.com/example/trajectory",
  "startMonth": "2026-11",
  "endMonth": null,
  "createdAt": "2026-12-13T09:29:00Z",
  "updatedAt": "2026-12-13T09:29:00Z"
}
```

`GET /api/details/projects` (`200`: array, newest start month first, no month last), `POST` (`201`), `PUT /{id}` (`200`), `DELETE /{id}` (`204`). The request has every field above except `id` and the timestamps. Rules: SRS 6.7.1; months are `yyyy-MM`.

### 10.4 Experience

`ExperienceResponse`:
```json
{
  "id": 8,
  "jobTitle": "Software Engineering Intern",
  "companyName": "Acme Labs",
  "location": "Pune",
  "employmentType": "INTERNSHIP",
  "startMonth": "2026-06",
  "endMonth": null,
  "current": true,
  "description": "Built REST APIs…",
  "createdAt": "2026-12-13T09:29:00Z",
  "updatedAt": "2026-12-13T09:29:00Z"
}
```

`current` is `true` when `endMonth` is `null`. `GET /api/details/experience` (`200`: current roles first, then the latest end month, then the latest start month), `POST` (`201`), `PUT /{id}` (`200`), `DELETE /{id}` (`204`). The request has `jobTitle`, `companyName`, `location`, `employmentType`, `startMonth`, `endMonth` and `description`. `employmentType` uses the same values as applications (3.5). Rules: SRS 6.7.1.

### 10.5 Education

`EducationResponse`:
```json
{
  "id": 4,
  "institution": "MIT World Peace University",
  "degree": "B.Tech",
  "fieldOfStudy": "Computer Engineering",
  "location": "Pune",
  "grade": "8.7 CGPA",
  "startDate": "2023-08-01",
  "endDate": "2027-05-31",
  "expected": true,
  "createdAt": "2026-12-14T09:29:00Z",
  "updatedAt": "2026-12-14T09:29:00Z"
}
```

`expected` is `true` when `endDate` is after today (the app's time zone, BR-04): the course is still running and the end date is the expected one. `GET /api/details/education` (`200`: latest end date first, then the latest start date), `POST` (`201`), `PUT /{id}` (`200`), `DELETE /{id}` (`204`). The request has `institution`, `degree`, `fieldOfStudy`, `location`, `grade`, `startDate` and `endDate`; dates are `yyyy-MM-dd`. Rules: SRS 6.7.1. Errors: `startDate` in the future, or `endDate` before `startDate`, is `400 VALIDATION_FAILED`.

---

## 11. Security and CORS Configuration

| Item | Setting |
|---|---|
| Public endpoints | `POST /api/auth/register`, `POST /api/auth/login`, `GET /actuator/health`, Swagger UI (`/swagger-ui/**`, `/v3/api-docs/**`) |
| Everything else | Requires a valid JWT |
| Sessions | Stateless (`SessionCreationPolicy.STATELESS`). No server-side sessions. |
| CSRF | Disabled. The API uses bearer tokens, not cookies. |
| CORS allowed origin | Only the configured frontend URL (NFR-04), from an environment variable |
| CORS allowed methods | `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS` |
| CORS allowed headers | `Authorization`, `Content-Type` |

Swagger UI is public so reviewers can browse the API from the deployed demo. Its Authorize button accepts a JWT for trying protected endpoints.

---

## 12. Design Decisions

| # | Decision | Reason |
|---|---|---|
| 1 | Status changes have their own endpoint (`PATCH .../status`) | Keeps transition rules and history recording in one place (FR-STS-01). A general `PUT` can't bypass them. |
| 2 | `/api/users/me` instead of `/api/users/{id}` | The user always comes from the token, so there's no ID to guess or tamper with. |
| 3 | `404` for other users' resources | Doesn't reveal that the resource exists (NFR-01). |
| 4 | Duplicate check returns `409` with an `allowDuplicate` retry | The warning comes from the backend, so it works the same from the UI and from direct API calls. |
| 5 | `allowedNextStatuses` in the detail response | The frontend never duplicates the transition table. The backend stays the only source of truth. |
| 6 | One dashboard endpoint | One round trip instead of three, so the landing page loads faster. |
| 7 | Machine-readable `code` in errors | The frontend can handle each error reliably without parsing message text. |
| 8 | History in its own endpoint | Details and history can load in parallel, and only history needs reloading after a status change. |
| 9 | Wrong current password returns `400`, not `401` | A `401` would make the frontend log the user out. |
| 10 | Location suggestions come from the user's own data plus a city list in the frontend | No external places service: no API key, no cost, nothing sent to a third party, and still any place can be typed. |
| 11 | My Details lists aren't paginated | At most 50 items per section (BR-16), so one response is small and the page can sort and copy without extra calls. |
| 12 | Reordering sends the full list of IDs | One request saves any move, and the backend can check that nothing is missing or foreign. |
| 13 | The government ID check runs on the backend | Frontend checks can be skipped by calling the API directly (NFR-05, NFR-15). |
| 14 | Months use `yyyy-MM` | Matches the browser's month picker, and avoids a made-up day. |
| 15 | A small `PATCH .../follow-up` endpoint | "Done" and "Remind in a week" on the dashboard change one field; a full `PUT` would need the whole form. |
| 16 | Follow-ups due come with the dashboard summary | The dashboard already loads it, so reminders need no extra request. |

---

## 13. Resolved Questions

| # | Question | Decision |
|---|---|---|
| 1 | Which time zone defines "today" for BR-03 and BR-04? | The `app.timezone` setting, default `Asia/Kolkata` (see 2.1). The server runs in UTC, so without it, dates entered between midnight and 5:30 AM IST would be rejected as future dates. |
| 2 | Should `counts.offers` include `HIRED`? | Yes (see 8.1). |
| 3 | Should `code` and `path` be added to NFR-06 in the SRS? | Yes. SRS updated in version 1.0.2. |

---

## Revision History

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 5 Nov 2026 | Sanika Bhatkar | Initial draft |
| 1.0.1 | 5 Nov 2026 | Sanika Bhatkar | Resolved open questions: app time zone, offers count, error fields |
| 1.1 | 19 Nov 2026 | Sanika Bhatkar | Added `405 METHOD_NOT_ALLOWED`; health response shows probe groups |
| 1.2 | 1 Dec 2026 | Sanika Bhatkar | Resume and version endpoints (section 9), `resumeVersionId` on applications and status changes, error codes `RESUME_LIMIT_REACHED`, `FILE_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE` |
| 1.3 | 13 Dec 2026 | Sanika Bhatkar | v1.3: `GET /api/applications/locations` (7.8), `jobSourceOther`, new `JobSource` values, decision 10 |
| 1.4 | 13 Dec 2026 | Sanika Bhatkar | v1.5 My Details: endpoints 23–42 (section 10), months `yyyy-MM`, `MY_DETAILS_LIMIT_REACHED`, certificate file types, decisions 11–14; later sections renumbered 11–13 |
| 1.4.1 | 14 Dec 2026 | Sanika Bhatkar | v1.5: Education, endpoints 43–46 (10.5) |
| 1.5 | 14 Dec 2026 | Sanika Bhatkar | v1.6 Follow-ups: `followUpDate` and `noResponse` on applications, endpoint 47 (7.9), `followUpsDue` on the dashboard, decisions 15–16 |
