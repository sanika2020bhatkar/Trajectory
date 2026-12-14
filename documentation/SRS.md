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
| My Details | The user's own toolkit for filling job application forms: quick details, certifications, projects, experience and education, each with copy buttons (v1.5) |
| Quick detail | One label and value the user often types into forms, e.g. "LinkedIn" and the profile link |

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

### 4.2 Roadmap after v1.0

**v1.1: Resumes and Security**
- Resumes page: create resumes (e.g. "Tech Resume", "Marketing Resume") and keep every version (v1, v2, …) until the user deletes it
- A resume version on every application (required except for Saved), chosen or uploaded from the application form
- Side-by-side PDF preview on the application form and the details page
- Change password moves to its own Security page

**v1.2: Quality and Motion**
- A visual redesign of the existing pages (the "Workspace" look: left sidebar, a slide-in menu on phones) and animations with GSAP that respect the "reduce motion" setting
- One Settings page with Profile, Security and Appearance tabs replaces the separate Profile and Security pages
- No new features or backend changes

**v1.3: Form upgrades**
- Location suggestions while typing: the user's own past locations first, then a list of Indian cities and "Remote"; any other place can still be typed (FR-APP-12)
- More "Where you found it" options in groups (job portals, direct, campus and events, social and communities), and "Other" opens a box to type where (FR-APP-13, BR-15)

**v1.4: Auto-fill (withdrawn)**
- Released on 13 Dec 2026 and removed the same day in v1.4.1: a free, rule-based reader of job links and pasted job descriptions. It left the job title and company blank on too many real pages and pasted posts, so it was taken out. The code stays in the Git history (v1.4 branch) for a future attempt.

**v1.5: My Details**
- A personal toolkit for application forms, on its own page with five tabs: quick details as label + value (name, address, phone, links, skills), certifications (name, provider, credential ID, credential link, issue and expiry dates, a PDF, JPG or PNG file), projects, experience and education (with exact start and end dates), each with copy buttons (section 6.7)
- Government ID numbers (Aadhaar, PAN, passport, voter ID, driving licence) and passwords are refused (BR-20)

**v1.6: Follow-ups**
- A follow-up date on each application: the day to check back if there's no reply (FR-APP-14)
- In-app reminders: a "Follow-ups due" list on the dashboard with "Done" and "Remind in a week" (FR-DSH-07, BR-22)
- A "No response" flag on applications still at Applied 21 days after applying (FR-STS-07, BR-23)

**Later**
- Contacts per application: recruiters' names and emails, and a log of emails sent (moved out of v1.6)
- Email reminders for follow-ups
- Sound and browser notifications for follow-ups (a sound alone was dropped in v1.6: browsers block it until the user clicks, and it would repeat on every visit)
- Interview round tracking
- Forgot password via email
- Refresh tokens with HttpOnly cookies
- CSV export
- Monthly statistics chart and upcoming interviews widget
- Auto-fill, rethought: free options first (read every JobPosting format: JSON-LD, Microdata and RDFa; tap-to-use suggestions for the title and company in pasted text), AI with a spending cap only if those aren't good enough
- CI/CD pipeline

### 4.3 Out of scope
Trajectory will not:
- Search for, recommend or scrape job listings
- Submit applications on the user's behalf
- Generate or analyze resumes
- Act as a recruitment portal or support recruiter/employer accounts
- Store government ID numbers or passwords for other websites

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
| FR-AUTH-08 | The system shall allow a user to change their password after confirming the current one, in the Security tab of the Settings page (separate from the Profile tab). | S |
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
| FR-APP-12 | The location field shall suggest places while the user types: their own past locations first, then a built-in list of Indian cities and "Remote". Any other place can still be typed (v1.3). | S |
| FR-APP-13 | The job source field shall offer the options in 6.2.1 in groups. Choosing "Other" shall show a text box for where the job was found (v1.3, BR-15). | S |
| FR-APP-14 | The system shall let a user set, change or clear a follow-up date on an application, from the form or the details page (v1.6). | S |

#### 6.2.1 Application fields

| Field | Type | Required | Constraints |
|---|---|---|---|
| Company name | Text | Yes | 1–150 characters |
| Job title | Text | Yes | 1–150 characters |
| Job description | Long text | No | Up to 20,000 characters |
| Job posting URL | URL | No | Valid http/https URL |
| Location | Text | No | Up to 150 characters; suggestions while typing (FR-APP-12) |
| Work mode | Enum | No | Onsite, Hybrid, Remote |
| Job source | Enum | No | LinkedIn, Naukri, Indeed, Internshala, Glassdoor, Wellfound (AngelList), Instahyre, Foundit (Monster), Cutshort, Company website, Referral, Recruiter reached out, Campus placement, Job fair, Hackathon, WhatsApp group, Telegram group, X (Twitter), Discord or Slack community, Other |
| Job source (other) | Text | No | Up to 100 characters; only kept when job source is Other (BR-15) |
| Employment type | Enum | No | Full-time, Part-time, Internship, Contract |
| Application date | Date | Conditional | See BR-03; cannot be in the future |
| Follow-up date | Date | No | Any date; the day to check back (FR-APP-14, BR-22) (v1.6) |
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
| FR-STS-07 | The system shall show a "No response" flag (a flag, not a status) on applications that are still at Applied 21 or more days after their application date (BR-23) (v1.6). | S |

### 6.4 Dashboard

| ID | Requirement | Priority |
|---|---|---|
| FR-DSH-01 | The system shall show the logged-in user a dashboard as the landing page after login. | M |
| FR-DSH-02 | The dashboard shall show counts for: total applications, active (non-terminal), interviews, offers (Offer Received + Hired), and closed (Not Selected + Withdrawn). | M |
| FR-DSH-03 | The dashboard shall show a status distribution chart. | M |
| FR-DSH-04 | The dashboard shall show the 5 most recently updated applications. | M |
| FR-DSH-05 | The dashboard shall show an empty state with an "Add your first application" prompt for new users. | M |
| FR-DSH-06 | The dashboard shall show applications per month for the last 6 months. | L |
| FR-DSH-07 | The dashboard shall list the follow-ups that are due (BR-22), oldest date first, with "Done" (clears the date) and "Remind in a week" (moves it 7 days from today) (v1.6). | S |

### 6.5 Appearance

| ID | Requirement | Priority |
|---|---|---|
| FR-UI-01 | The system shall offer Light, Dark and System themes. System follows the device's setting and is the default. | S |
| FR-UI-02 | The system shall let the user switch theme from the account menu and from the Appearance tab of the Settings page. | S |
| FR-UI-03 | The system shall remember the chosen theme in the browser (localStorage). No backend change is needed. | S |

### 6.6 Resumes (v1.1)

Priorities in this section apply to v1.1. A **resume** is a named document (e.g. "Tech Resume"); each upload of it is a **version** (v1, v2, …).

| ID | Requirement | Priority |
|---|---|---|
| FR-RES-01 | The system shall provide a Resumes page, reached from the main navigation. | M |
| FR-RES-02 | The system shall let a user create a resume by giving it a name and uploading its first version: a PDF of at most 2 MB. | M |
| FR-RES-03 | The system shall let a user upload a new version of an existing resume. Older versions are kept. | M |
| FR-RES-04 | The system shall list each resume with all its versions (version number, file name, size, upload date, and how many applications use it), newest first. | M |
| FR-RES-05 | The system shall let a user preview any version inside the page, open it in a new tab, or download it. | M |
| FR-RES-06 | The system shall let a user rename a resume. | S |
| FR-RES-07 | The system shall let a user delete a single version or a whole resume (all its versions), after a confirmation that says how many applications use it. | M |
| FR-RES-08 | When adding or editing an application, the system shall let the user choose a resume and version (the latest by default), or upload a new resume or a new version without leaving the form. | M |
| FR-RES-09 | The application form shall show a preview of the chosen resume version beside the form (below it on narrow screens). | M |
| FR-RES-10 | The application details page shall show the linked resume and version, with a preview and buttons to open or download it. | M |
| FR-RES-11 | Changing status from Saved to Applied shall ask for a resume version if the application has none. | M |

### 6.7 My Details (v1.5)

Priorities in this section apply to v1.5. My Details keeps what the user types again and again into job application forms, so it can be copied instead of retyped.

| ID | Requirement | Priority |
|---|---|---|
| FR-DET-01 | The system shall provide a My Details page, reached from the main navigation, with five tabs: Quick details, Certifications, Projects, Experience and Education. Each tab has its own address so Back and bookmarks work. | M |
| FR-DET-02 | The system shall let a user add, edit and delete quick details (a label and a value), and move each one up or down to set their order. When there are none, the page suggests common labels (Full name, Email, Phone, LinkedIn, GitHub, Portfolio, Address, Skills). | M |
| FR-DET-03 | The system shall let a user add, edit and delete certifications: name, provider, credential ID, credential link, issue date and expiry date ("No expiry" when empty), newest first. | M |
| FR-DET-04 | The system shall let a user attach one file to a certification (PDF, JPG or PNG, at most 2 MB), replace or remove it, and preview, open or download it. | M |
| FR-DET-05 | Each certification shall show "Expired" after its expiry date, and "Expires soon" in the 60 days before it. | S |
| FR-DET-06 | The system shall let a user add, edit and delete projects: name, description, technologies, project link, source code link, and start and end month (both optional). | M |
| FR-DET-07 | The system shall let a user add, edit and delete experience entries: job title, company, location, employment type, start month, end month (empty means "I currently work here") and description. Current roles come first, then the newest. | M |
| FR-DET-08 | Every value shall have a copy button, and every certification, project, experience and education entry a "Copy all" button that copies it as plain text. The page confirms each copy. | M |
| FR-DET-09 | The page shall explain that government ID numbers and passwords must not be saved, and the system shall refuse them (BR-20). | M |
| FR-DET-10 | The system shall let a user add, edit and delete education entries: institution, degree, field of study, location, grade, start date and end date (full dates). An end date in the future shows as "Expected" (expected graduation). The latest end date comes first, and dates can be copied as DD/MM/YYYY. | M |

#### 6.7.1 Field rules

| Item | Field | Rules |
|---|---|---|
| Quick detail | Label | Required, 1–60 characters |
| | Value | Required, 1–2,000 characters (several lines allowed, e.g. an address) |
| Certification | Name | Required, 1–150 characters |
| | Provider | Optional, up to 150 characters (e.g. "Coursera", "AWS") |
| | Credential ID | Optional, up to 100 characters |
| | Credential link | Optional, http or https, up to 2,048 characters |
| | Issue date | Optional, not in the future |
| | Expiry date | Optional, not before the issue date |
| Project | Name | Required, 1–150 characters |
| | Description | Optional, up to 5,000 characters |
| | Technologies | Optional, up to 500 characters (e.g. "Java, Spring Boot, React") |
| | Project link, Source code link | Optional, http or https, up to 2,048 characters each |
| | Start month, End month | Optional; not in the future; the end not before the start |
| Experience | Job title, Company | Required, 1–150 characters each |
| | Location | Optional, up to 150 characters (with the same suggestions as applications) |
| | Employment type | Optional: Full-time, Part-time, Internship, Contract |
| | Start month | Required, not in the future |
| | End month | Optional (empty = current role); not in the future, not before the start |
| | Description | Optional, up to 5,000 characters |
| Education | Institution, Degree | Required, 1–150 characters each (e.g. "MIT World Peace University", "B.Tech" or "HSC (12th)") |
| | Field of study | Optional, up to 150 characters (e.g. "Computer Engineering") |
| | Location | Optional, up to 150 characters (with the same suggestions as applications) |
| | Grade | Optional, up to 50 characters, free text (e.g. "8.7 CGPA" or "89%") |
| | Start date | Required, a full date, not in the future |
| | End date | Required, a full date, not before the start date; may be in the future (expected end) |

Months are stored as the first day of the month (BR-21).

### 6.8 Later modules (summary only)

| ID | Requirement | Priority |
|---|---|---|
| FR-AUTO-01 | Auto-fill the application form from a job link or pasted job description (tried in v1.4 and withdrawn; see 4.2 Later). | L |
| FR-CON-01 | Contacts per application: recruiter name, email and role, and a log of emails sent. | L |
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
| NFR-15 | Privacy | My Details shall never store government ID numbers or passwords (BR-20). The check runs on the backend, so it also applies to direct API calls. |

---

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-01 | A user can access only their own applications, history, resumes, files and profile. |
| BR-02 | Email addresses are unique and case-insensitive. |
| BR-03 | Application date is required for every status except Saved. When an application moves from Saved to Applied without a date, the system sets it to today's date. |
| BR-04 | Application date cannot be in the future. "Today" for BR-03 and BR-04 is determined in the application's configured time zone (default Asia/Kolkata), not the server's clock. |
| BR-05 | Status can change only through the transitions in section 9.2. |
| BR-06 | A possible duplicate is another application by the same user with the same company name and job title (trimmed, case-insensitive) in a non-terminal status. The system warns the user, who can confirm to save anyway. |
| BR-07 | Terminal statuses (Hired, Not Selected, Withdrawn) cannot be changed in v1. |
| BR-08 | Deleting an application also deletes its history entries. |
| BR-09 | History entries are created only by the system and are read-only. |
| BR-10 | A user can have at most 10 resumes, and each resume at most 10 versions. |
| BR-11 | A resume version must be a PDF file of at most 2 MB. The type is checked from the file's content, not only its name. |
| BR-12 | An application whose status is not Saved must have a resume version. It can only link to a version owned by the same user. |
| BR-13 | Version numbers are assigned automatically (v1, v2, …) and never reused or renumbered, even after a version is deleted. |
| BR-14 | Deleting a version or resume never deletes applications. Applications that used it show "Resume deleted", and must get a new version the next time they are edited. |
| BR-15 | The "Other" job source text is optional and kept only when the job source is Other. Choosing any other source, or none, clears it. |
| BR-16 | A user can have at most 50 quick details, 50 certifications, 50 projects, 50 experience entries and 50 education entries. |
| BR-17 | A certification file must be a PDF, JPG or PNG of at most 2 MB, checked from the file's content. A certification has at most one file; uploading another replaces it, and deleting the certification deletes its file. |
| BR-18 | A certification is "Expired" when today is after its expiry date, and "Expires soon" when the expiry date is today or within the next 60 days. "Today" uses the app's time zone (BR-04). |
| BR-19 | Quick details keep the order the user sets. A new one goes to the end. |
| BR-20 | My Details refuses government ID numbers and passwords: a quick detail label that names one (Aadhaar, PAN, passport, voter ID, driving licence, password), and any value that looks like an Aadhaar number (12 digits with a valid Aadhaar check digit) or a PAN (5 letters, 4 digits, 1 letter). |
| BR-21 | Project and experience dates are months. They are stored as the first day of the month, and a month is "in the future" only if it is after the current month. |
| BR-22 | A follow-up is "due" when its date is today or earlier and the application is active (not Hired, Not Selected or Withdrawn). Closed applications keep their date but never remind. Setting or clearing a follow-up date does not add a history entry. "Today" uses the app's time zone (BR-04). |
| BR-23 | An application is "No response" when its status is Applied and its application date is 21 or more days before today. It is calculated when read, never stored, and disappears as soon as the status changes. |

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

### 11.1 Acceptance criteria (v1.1)

1. A user can create a resume with a PDF up to 2 MB, add new versions, and keeps all old versions until deleting them.
2. A larger file or a non-PDF is rejected with a clear message.
3. A user cannot see, preview or download another user's resumes or files (404).
4. Adding an application with any status except Saved requires a resume version; one can be uploaded from the form.
5. The application form and details page show the chosen version in a preview beside the details.
6. An application keeps the exact version it was sent with, even after newer versions are uploaded.
7. Deleting a version or resume leaves its applications intact, showing "Resume deleted".
8. Change password is on its own Security page and still requires the current password (since v1.2, the Security tab of Settings).
9. All of this works locally, in Docker and in the deployed app.

### 11.2 Acceptance criteria (v1.3)

1. Typing in Location suggests the user's own past locations first, then Indian cities and "Remote"; a place that isn't in the list can still be saved.
2. Location suggestions never include another user's locations.
3. "Where you found it" offers every option in 6.2.1, grouped.
4. Choosing "Other" shows a text box; the text is saved, shown on the details page, and kept when editing.
5. Switching from Other to another source clears the text (BR-15).
6. Applications saved before v1.3 keep their source unchanged.
7. All of this works locally, in Docker and in the deployed app.

### 11.3 Acceptance criteria (v1.5)

1. My Details is in the main navigation and has Quick details, Certifications, Projects, Experience and Education tabs.
2. A user can add, edit, delete and reorder quick details, and copy any value with one click.
3. A user can add certifications with a PDF, JPG or PNG up to 2 MB, preview and download the file, and sees "Expired" or "Expires soon" when it applies.
4. A user can add projects and experience entries; current roles come first, and "Copy all" copies an entry as plain text.
5. A user can add education entries with exact start and end dates; a future end date shows as "Expected", and dates copy as DD/MM/YYYY.
6. An Aadhaar number, a PAN, or a label such as "Password" is refused with a clear message (BR-20).
7. A user cannot see, change or download another user's details or files (404).
8. Every tab works at 360 px.
9. All of this works locally, in Docker and in the deployed app.

### 11.4 Acceptance criteria (v1.6)

1. A user can set a follow-up date when adding or editing an application, and set, change or clear it from the details page.
2. The dashboard lists active applications whose follow-up date is today or earlier, oldest first, with how overdue each one is.
3. "Done" clears the follow-up date and "Remind in a week" moves it to 7 days from today; the item leaves the list.
4. Closed applications (Hired, Not Selected, Withdrawn) never appear in the follow-up list.
5. An application still at Applied 21 days after its application date shows a "No response" badge in the list and on its details page; at 20 days it doesn't.
6. A user cannot see or change another user's follow-ups (404).
7. Every changed page works at 360 px.
8. All of this works locally, in Docker and in the deployed app.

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
| 1.1 | 1 Dec 2026 | Sanika Bhatkar | v1.1 scope: resumes with versions, resume per application, PDF preview (6.6, BR-10–14), Security page (FR-AUTH-08); roadmap for v1.2 auto-fill and v1.3 My Details |
| 1.2 | 12 Dec 2026 | Sanika Bhatkar | v1.2 Quality and Motion: roadmap reordered (v1.2 redesign, v1.3 My Details, v1.4 Auto-fill, v1.5 Contacts); Settings page with tabs (FR-AUTH-08, FR-UI-02) |
| 1.2.1 | 12 Dec 2026 | Sanika Bhatkar | FR-AUTO-01 moved to v1.4 to match the roadmap |
| 1.3 | 13 Dec 2026 | Sanika Bhatkar | v1.3 Form upgrades: location suggestions (FR-APP-12), more job sources and "Other" text (FR-APP-13, BR-15), acceptance criteria 11.2; roadmap: v1.4 Auto-fill, v1.5 My Details, v1.6 Contacts |
| 1.3.1 | 13 Dec 2026 | Sanika Bhatkar | v1.4.1: Auto-fill withdrawn (4.2, FR-AUTO-01 back to Later) |
| 1.4 | 13 Dec 2026 | Sanika Bhatkar | v1.5 My Details: section 6.7 (FR-DET-01–09, field rules 6.7.1), NFR-15, BR-16–21, acceptance criteria 11.3; later modules move to 6.8 |
| 1.4.1 | 14 Dec 2026 | Sanika Bhatkar | v1.5: Education added to My Details (FR-DET-10, field rules, BR-16, acceptance criteria 11.3) |
| 1.5 | 14 Dec 2026 | Sanika Bhatkar | v1.6 Follow-ups: follow-up date (FR-APP-14), follow-ups due on the dashboard (FR-DSH-07), "No response" flag now 21 days at Applied (FR-STS-07), BR-22–23, acceptance criteria 11.4; contacts moved to Later (FR-CON-01) |
| 1.5.1 | 14 Dec 2026 | Sanika Bhatkar | Later: sound and browser notifications for follow-ups |
