# RoleSync — Complete Technical and Functional Audit

Audit date: 2026-12-19  
Scope: the current workspace at `b:\Air - Fall 2026\Projects-5th sem\rolesync`  
Audit type: source inspection, test/build execution, and code-level workflow tracing. No application code was modified.

## 1. Project Overview

RoleSync is a React/Vite career-analysis application with a separate Python/FastAPI and MongoDB backend. The repository contains two related but not fully unified product paths:

1. **Client-only career analyzer:** résumé text extraction, browser-side Siamese-BiLSTM inference, keyword matching, local history, Jooble discovery, local saved jobs, and local application-status tracking.
2. **Multi-role account platform:** FastAPI authentication, job-seeker/recruiter/admin dashboards, recruiter job publishing, applications, MongoDB persistence, and role checks.

The two paths are not integrated. The account platform uses MongoDB, but the analyzer's reports, saved jobs, and application statuses remain in browser `localStorage`; they are not connected to a logged-in account.

## 2. Technology Stack

| Layer | Implemented technology | Evidence |
|---|---|---|
| Frontend | React 19, Vite 7, Lucide React | `package.json`, `main.jsx`, `pages.jsx`, `platform.jsx` |
| Client ML | Web Worker, Float32Array inference, pretrained Siamese BiLSTM | `worker.js`, `model.js`, `public/encoder.bin`, `public/vocab.json` |
| PDF extraction | pdfjs-dist | `main.jsx` |
| Job discovery | Jooble REST API through Node or FastAPI proxy | `server/jooble.js`, `api/jobs.js`, `backend/routers/jobs.py` |
| Backend | FastAPI, Uvicorn | `backend/main.py`, `backend/requirements.txt` |
| Database | MongoDB/MongoDB Atlas through Motor | `backend/database.py` |
| Authentication | bcrypt password hashing, signed JWT cookie | `backend/security.py`, `backend/routers/auth.py` |
| Tests | Node `node:test`; Python pytest files | `test/*.test.js`, `backend/tests/*.py` |

## 3. Complete Project Architecture

```mermaid
flowchart LR
  Browser[React/Vite browser app] --> Analyzer[Local résumé analyzer]
  Browser --> LocalStorage[(localStorage: reports and saved jobs)]
  Browser --> JoobleNode[Node/Vite or Vercel Jooble proxy]
  Browser --> FastAPI[FastAPI account API]
  Analyzer --> Worker[Browser Web Worker]
  Worker --> Model[(encoder.bin + vocab.json)]
  JoobleNode --> Jooble[Jooble API]
  FastAPI --> Mongo[(MongoDB)]
  FastAPI --> JoobleFast[FastAPI Jooble proxy]
  JoobleFast --> Jooble
```

The architecture is split. `VITE_API_BASE_URL` is configured to `http://localhost:8000`, so the browser account and job-search calls currently target FastAPI. The Node/Vercel Jooble proxy is a second implementation that is not used by the configured local account path.

## 4. Project Folder and File Analysis

| Path | Purpose | Actual status |
|---|---|---|
| `main.jsx` | Root application, analyzer, local history, tabs, local saved-job state | Implemented; primary client-only flow |
| `pages.jsx` | Home and local dashboard | Implemented; dashboard is local only |
| `discover.jsx` | Jooble search, filtering, ranking display, saved-job UI | Implemented; search is public and save is local |
| `platform.jsx` | Login/register and role dashboards | Implemented; account API integration |
| `api.js` | FastAPI browser client | Implemented; incomplete API surface |
| `career.js` | Skill/profile extraction and search-query generation | Implemented rule-based logic |
| `ranking.js` | Weighted job compatibility formula | Implemented rule-based logic |
| `model.js` | Browser Siamese-BiLSTM inference | Implemented and directly executed |
| `worker.js` | Loads model assets and performs inference | Implemented |
| `saved-jobs.js` | `localStorage` saved-job store | Implemented, browser-only |
| `server/jooble.js` | Node Jooble service with timeout/cache/normalization | Implemented |
| `api/jobs.js` | Vercel-style serverless Jooble handler | Implemented but not the configured FastAPI path |
| `vite.config.js` | Vite local Node Jooble middleware | Implemented; route collision risk |
| `backend/main.py` | FastAPI app, CORS, routers, health | Implemented |
| `backend/routers/auth.py` | Registration/login/logout | Implemented |
| `backend/routers/profiles.py` | Current user/profile update | Implemented; frontend mostly unused |
| `backend/routers/jobs.py` | Recruiter job CRUD and Jooble search | Implemented |
| `backend/routers/data.py` | Saved jobs, applications, notifications | Implemented; frontend mostly unused |
| `backend/routers/resumes.py` | Resume text save/get | Implemented; frontend unused |
| `backend/routers/recruiters.py` | Recruiter profile/jobs/applications/review | Implemented; UI only partly uses it |
| `backend/routers/admin.py` | Admin dashboard and moderation | Implemented; UI only partly uses it |
| `backend/database.py` | MongoDB connection and indexes | Implemented; runtime not verified |
| `backend/security.py` | bcrypt and JWT | Implemented |
| `backend/seed_admin.py` | Controlled admin creation | Implemented; edge case exists |
| `backend/tests/` | Python unit tests | Present; not executed in this environment |
| `test/` | Node unit tests | Present and passing |
| `docs/` | Design/runtime documentation | Mostly historical/intent documents; some claims are stale |
| `dist/` | Generated production bundle | Existing build output |
| `ml/` | Training notebook | Not executed |
| `best.pt`, `vocabulary.json` | Training/export source assets | Present, but browser uses exported `public` assets |

## 5. All Existing Features

| Feature | Category | Evidence and limitations |
|---|---|---|
| Home page/navigation | WORKING | React state tabs; build succeeds |
| PDF/TXT resume extraction | WORKING by implementation | PDF.js and file.text; browser interaction not executed |
| Resume paste | WORKING | Client textarea |
| Browser ML inference | WORKING | Direct Node execution produced strong result, confidence 78.3 |
| Keyword matched/missing list | WORKING | Rule-based limited dictionary |
| Local report history | PARTIALLY WORKING | Persists in `localStorage`, but storage errors are silently ignored |
| Local saved jobs | PARTIALLY WORKING | Persists in browser only; no account synchronization |
| Local application status | PARTIALLY WORKING | Status is local and not a real application submission |
| Jooble discovery | UNVERIFIED | Code and tests exist; live Jooble credentials/connectivity were not executed |
| Compatibility ranking | WORKING | Deterministic rule-based formula; unit-tested |
| Registration/login/logout | UNVERIFIED | Implemented in FastAPI; runtime/database unavailable |
| MongoDB persistence | UNVERIFIED | Connection and writes require live credentials |
| Recruiter job publishing | UNVERIFIED | Backend/frontend integration exists; database/runtime unavailable |
| Recruiter application review | FRONTEND ONLY / PARTIAL | Backend endpoint exists; frontend does not expose status controls |
| Job-seeker application submission | UNVERIFIED | Backend and frontend exist; database/runtime unavailable |
| Admin moderation | FRONTEND ONLY / PARTIAL | Backend endpoints exist; frontend admin view is read-only |
| Resume server save/get | FRONTEND ONLY | Backend exists; frontend never calls it |
| Server-side saved jobs | FRONTEND ONLY | Backend exists; frontend never calls it |
| User profile update | FRONTEND ONLY | Backend exists; frontend never calls it |
| Notifications | MISSING from frontend | Backend endpoint exists, no UI/API client call |
| Email verification | MISSING | Field is created but never enforced |
| Password reset | MISSING | No endpoint or UI |
| Refresh tokens | MISSING | One JWT session cookie only |

## 6. Complete Guest User Flow

```mermaid
flowchart TD
  A[Guest opens app] --> B[Home]
  B --> C[Analyzer]
  C --> D[Upload/paste resume]
  C --> E[Paste job description]
  D --> F[Browser PDF/TXT extraction]
  E --> G[Analyze]
  F --> G
  G --> H[Web Worker model inference]
  H --> I[Keyword comparison]
  I --> J[Result and local history]
  A --> K[Discover Jobs]
  K --> L[Public Jooble search]
  L --> M[Rank jobs locally]
  M --> N[Save job to localStorage]
  N --> O[Update local status]
  A --> P[Account]
  P --> Q[Login/register]
```

- A guest can upload/paste a resume and analyze it locally.
- The resume text is not sent to the backend.
- The uploaded resume is not stored permanently. Only the current React state holds it.
- The result is stored in `localStorage` under `cmHistory`.
- A guest can view previous reports from the same browser because history is local.
- A guest can search public Jooble jobs.
- A guest can view job details and source links.
- A guest can save jobs and status values without authentication. This is browser-local only.
- A guest cannot submit a recruiter-platform application because `/api/applications` requires `job_seeker`.
- A guest can use the external "Apply Now" link for Jooble jobs, which leaves the application to the source site.
- Protected account pages are not route-protected, but the Account component calls `/api/users/me`; unauthenticated users see login/register.
- Refresh loses current résumé/job-description input and current tab, but `localStorage` history/saved jobs survive.
- Closing/reopening the app preserves local history/saved jobs, but not current input or tab.
- A guest can inspect a previously logged-in user's local reports/saved jobs on the same browser. There is no user binding.

## 7. Complete Registered User Flow

### Job seeker

1. Register/login in `platform.jsx`.
2. FastAPI creates a session cookie or validates credentials.
3. `api.me()` returns user identity and profile data.
4. `JobSeekerTools` loads recruiter-published jobs and the user's applications.
5. The user can select a recruiter job and submit a cover letter.
6. FastAPI creates an application tied to user, job, and recruiter.
7. The applications endpoint retrieves only that user's applications.
8. The UI displays application status, but no status-update control is provided.

The user-specific backend application workflow is implemented, but database/runtime execution was not verified.

### Recruiter

1. Register with role `recruiter`.
2. FastAPI creates a recruiter profile.
3. Recruiter tools load profile, own jobs, and own applicants.
4. Recruiter can create/edit/close/delete own jobs.
5. Backend checks `recruiterId` ownership.
6. Recruiter can retrieve applicants, but the frontend does not expose the backend review-status update control.

### Admin

1. Admin account is created through `backend.seed_admin.py`.
2. Admin dashboard reads metrics, users, jobs, and applications.
3. Backend supports account suspension and job moderation, but the frontend does not expose those controls.

### Session and persistence

- Session is a signed JWT stored in an HTTP-only cookie.
- There is no refresh-token flow.
- Cookie expiry is `SESSION_DAYS` (default 7).
- Logout deletes the cookie.
- Backend user-specific data is isolated by `userId` or `recruiterId`.
- Analyzer history and saved-job status are not isolated by user.

## 8. Authentication and Authorization Flow

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant DB
  UI->>API: POST /api/auth/login
  API->>DB: find user by email
  DB-->>API: passwordHash, role, accountStatus
  API->>API: bcrypt verify
  API-->>UI: HTTP-only session JWT cookie
  UI->>API: protected request + cookie
  API->>API: decode JWT
  API->>DB: find user by sub
  DB-->>API: active user
  API->>API: require_role check
  API-->>UI: protected response
```

Authentication is enforced in the backend for protected routers through `Depends(current_user)` and `require_role`. The frontend hides controls, but direct API calls are still checked.

### Authorization table

| Action | Authentication | Role |
|---|---|---|
| Analyze résumé locally | Not required | Any |
| Search Jooble | Not required | Any |
| Save/update local job status | Not required | Any |
| Register/login/logout | Public | Any |
| Get current user | Required | Any active account |
| Update job-seeker profile | Required | `job_seeker` |
| Save/get resume text | Required | `job_seeker` |
| Save/unsave backend job | Required | `job_seeker` |
| Submit application | Required | `job_seeker` |
| Update own application | Required | `job_seeker` |
| Create/edit/delete recruiter job | Required | `recruiter` |
| Review own application | Required | `recruiter` |
| Admin dashboard/users/jobs/apps | Required | `admin` |
| Suspend user/moderate job | Required | `admin` |

Good authorization behavior:

- Recruiter job edits/deletes include `recruiterId` in the database filter.
- Applications are retrieved by `userId`.
- Application updates include `userId`.
- Recruiter application review includes `recruiterId`.
- Admin endpoints use `require_role("admin")`.

## 9. Resume Upload and Analysis Flow

```mermaid
flowchart LR
  U[User] --> UI[main.jsx analyzer]
  UI --> Extract[extract()]
  Extract --> TXT[File.text]
  Extract --> PDF[pdfjs-dist]
  UI --> Worker[worker.js]
  Worker --> Assets[encoder.bin + vocab.json]
  Worker --> Model[predictor in model.js]
  Model --> Result[strong/weak + confidence]
  UI --> Keywords[career.js skill dictionary]
  Keywords --> Report[matched/missing skills]
  Report --> History[cmHistory localStorage]
```

- `main.jsx` accepts PDF/TXT up to 5 MB.
- TXT is read directly; PDF text is extracted with PDF.js.
- Scanned/image-only PDFs cannot produce text.
- The browser worker loads model assets from `/encoder.bin` and `/vocab.json`.
- The model uses at most 220 tokens per input.
- Keyword matching uses the separate limited `SKILL_TERMS` dictionary.
- The report is saved to `cmHistory` in local storage.
- `backend/routers/resumes.py` can save resume text, but the frontend never invokes it.

## 10. AI Job Matching Flow

The project has two matching mechanisms:

1. **Resume-to-job-description neural prediction:** `model.js` + `worker.js`.
2. **Job discovery compatibility ranking:** `ranking.js`.

### Neural prediction

- The model is a Siamese BiLSTM exported from the supplied RJDB weights.
- It computes a strong/weak class and a confidence value.
- Confidence is `sigmoid(abs(logit1 - logit0)) * 100`, not a calibrated hiring probability.
- Direct execution produced `strong: true`, `confidence: 78.3`, `truncated: false` for the sample pair.

### Rule-based job ranking

`rankJobs()` uses:

| Component | Weight |
|---|---:|
| Technical skills | 35 |
| Experience compatibility | 25 |
| Semantic token overlap | 20 |
| Education compatibility | 10 |
| Project/demonstrated skill overlap | 10 |

The formula is deterministic and unit-tested. It does not call an AI API or ML service.

## 11. Job Discovery Flow

```mermaid
flowchart TD
  A[Discover Jobs] --> B[Build profile search queries]
  B --> C[POST /api/jobs/search]
  C --> D[FastAPI or Node Jooble proxy]
  D --> E[Jooble API]
  E --> F[Normalize/deduplicate]
  F --> G[rankJobs]
  G --> H[Filter and sort]
  H --> I[Job cards]
```

- Public discovery is implemented.
- FastAPI and Node have separate Jooble implementations.
- FastAPI's search endpoint does not persist external jobs.
- The Node service caches successful searches in process memory.
- The frontend uses `api.searchJobs`, which sends `/api/jobs/search` to `VITE_API_BASE_URL`.
- The Vercel serverless file only handles POST `/api/jobs`, not `/api/jobs/search`.
- Live Jooble connectivity was not verified.

## 12. Save Job Flow

```mermaid
flowchart LR
  A[Click Save Job] --> B[main.jsx saveJob]
  B --> C[createSavedJobsStore]
  C --> D[cmSavedJobs localStorage]
  D --> E[React savedJobs state]
  E --> F[Saved tab and dashboard]
```

- Save/unsave/status update are entirely browser-local.
- No backend API call is made.
- `backend/routers/data.py` has backend saved-job endpoints, but `api.js` does not expose them and the frontend never calls them.
- Saved jobs survive refresh/reopen on the same browser.
- Saved jobs are shared across all account users on that browser.
- Logout does not clear saved jobs.

## 13. Job Application Flow

```mermaid
flowchart TD
  A[Recruiter publishes job] --> B[MongoDB jobs]
  B --> C[Job seeker loads recruiter jobs]
  C --> D[Select job and submit cover letter]
  D --> E[POST /api/applications]
  E --> F[Validate recruiter job published]
  F --> G[Create application]
  G --> H[MongoDB applications]
  H --> I[GET /api/applications]
  I --> J[Job-seeker dashboard]
  H --> K[Recruiter applications]
  K --> L[Review endpoint available]
```

The backend flow is complete by implementation. The frontend flow is incomplete:

- Job-seeker application status update is not exposed.
- Recruiter application status review is not exposed.
- No external Jooble job can be submitted to the platform.
- The external Apply Now link does not create a platform application record.

## 14. User Dashboard Flow

The application has two dashboards:

1. **Local career dashboard (`pages.jsx`):** reports, saved jobs, and local status.
2. **Account role dashboard (`platform.jsx`):** authenticated MongoDB-backed role tools.

The local dashboard is not account-aware. It derives all metrics from React state and `localStorage`.

The account dashboard:

- Job seeker: recruiter jobs, application form, application list.
- Recruiter: profile, job CRUD, applicant list.
- Admin: metrics, users, jobs, applications.

## 15. Database Architecture and Relationships

```mermaid
erDiagram
  USERS ||--o| JOB_SEEKER_PROFILES : has
  USERS ||--o| RECRUITER_PROFILES : has
  USERS ||--o{ SAVED_JOBS : saves
  USERS ||--o{ APPLICATIONS : submits
  USERS ||--o{ ADMIN_LOGS : creates
  USERS ||--o{ NOTIFICATIONS : receives
  RECRUITER_PROFILES ||--o{ JOBS : company_profile
  USERS ||--o{ JOBS : recruiter_owns
  JOBS ||--o{ APPLICATIONS : receives
  JOBS ||--o{ SAVED_JOBS : referenced_by
```

| Collection | Key fields | Ownership |
|---|---|---|
| `users` | `_id`, email, passwordHash, role, accountStatus | User |
| `job_seeker_profiles` | userId, skills, education, experience, projects, resume | Job seeker |
| `recruiter_profiles` | userId, companyName, companyWebsite, verificationStatus | Recruiter |
| `jobs` | `_id`, source, recruiterId, title, description, status | Recruiter |
| `saved_jobs` | userId, jobId, status is not stored | Job seeker |
| `applications` | userId, jobId, recruiterId, status, coverLetter | Job seeker/recruiter |
| `notifications` | userId, createdAt | User |
| `admin_logs` | adminId, action, targetType, targetId | Admin |

No separate resume collection or analysis-result collection exists.

## 16. Data Persistence Analysis

| Data | Storage | Survives refresh/logout |
|---|---|---|
| Current résumé text | React state | No |
| Current job description | React state | No |
| Resume analysis report | `cmHistory` localStorage | Yes, same browser |
| Saved jobs | `cmSavedJobs` localStorage | Yes, same browser |
| Local application status | `cmSavedJobs` localStorage | Yes, same browser |
| Account session | HTTP-only JWT cookie | Until expiry/logout |
| User/profile | MongoDB | Yes, if database available |
| Resume text backend | Embedded in `job_seeker_profiles` | Yes, if frontend calls endpoint |
| Backend saved jobs | MongoDB `saved_jobs` | Yes, if frontend calls endpoint |
| Platform applications | MongoDB `applications` | Yes, if database available |
| External Jooble jobs | Temporary API response only | No |

The user asked for permanent resume history and application history. The current system only has permanent backend application history; resume analysis history is local.

## 17. Complete API Endpoint Inventory

### FastAPI

| Method | Endpoint | Purpose | Auth | Controller | Database operation | Status |
|---|---|---|---|---|---|---|
| GET | `/api/health` | DB health | No | `main.health` | Ping | Implemented, runtime unverified |
| POST | `/api/auth/register` | Create account/profile/session | No | `auth.register` | Insert user/profile | Implemented |
| POST | `/api/auth/login` | Validate credentials/session | No | `auth.login` | Find user | Implemented |
| POST | `/api/auth/logout` | Delete cookie | No | `auth.logout` | None | Implemented |
| GET | `/api/users/me` | Current user/profile | Yes | `profiles.me` | Find profile | Implemented |
| PUT | `/api/users/me/profile` | Update job-seeker profile | Job seeker | `profiles.update_profile` | Update profile | Implemented, frontend unused |
| GET | `/api/jobs` | Discover published jobs | No | `jobs.discover` | Find jobs | Implemented |
| POST | `/api/jobs/search` | Search Jooble | No | `jobs.search_jobs` | None | Implemented |
| POST | `/api/jobs` | Create recruiter job | Recruiter | `jobs.create_job` | Insert job | Implemented |
| PUT | `/api/jobs/{job_id}` | Edit own job | Recruiter | `jobs.edit_job` | Update own job | Implemented |
| PATCH | `/api/jobs/{job_id}/status` | Change own job status | Recruiter | `jobs.update_job_status` | Update own job | Implemented |
| DELETE | `/api/jobs/{job_id}` | Delete own job | Recruiter | `jobs.delete_job` | Delete own job | Implemented |
| POST | `/api/saved-jobs` | Save a backend job | Job seeker | `data.save_job` | Upsert saved job | Implemented, frontend unused |
| GET | `/api/saved-jobs` | List saved references | Job seeker | `data.saved_jobs` | Find saved jobs | Implemented, frontend unused |
| DELETE | `/api/saved-jobs/{job_id}` | Unsave | Job seeker | `data.unsave_job` | Delete saved reference | Implemented, frontend unused |
| POST | `/api/saved-jobs/import` | Import local saved IDs | Job seeker | `data.import_saved_jobs` | Upsert references | Implemented, frontend unused |
| POST | `/api/applications` | Submit application | Job seeker | `data.apply` | Insert application | Implemented |
| GET | `/api/applications` | List own applications | Job seeker | `data.applications` | Find applications/jobs | Implemented |
| PUT | `/api/applications/{application_id}` | Update own application | Job seeker | `data.update_application` | Update own application | Implemented, frontend unused |
| GET | `/api/notifications` | List notifications | Any active role | `data.notifications` | Find notifications | Implemented, frontend unused |
| GET | `/api/admin/dashboard` | Platform metrics | Admin | `admin.dashboard` | Count documents | Implemented |
| POST | `/api/admin/users/{user_id}/status` | Suspend/reactivate user | Admin | `admin.set_user_status` | Update user | Implemented, frontend unused |
| GET | `/api/admin/users` | List users | Admin | `admin.users` | Find users/profile | Implemented |
| GET | `/api/admin/jobs` | List jobs | Admin | `admin.jobs` | Find jobs/users | Implemented |
| GET | `/api/admin/applications` | List applications | Admin | `admin.applications` | Find apps/users/jobs | Implemented |
| GET | `/api/admin/activity` | Admin logs | Admin | `admin.activity` | Find logs | Implemented |
| POST | `/api/admin/jobs/{job_id}/moderate` | Moderate job | Admin | `admin.moderate_job` | Update job | Implemented, frontend unused |
| GET | `/api/recruiters/me` | Recruiter profile | Recruiter | `recruiters.recruiter_profile` | Find profile | Implemented |
| PUT | `/api/recruiters/me` | Update recruiter profile | Recruiter | `recruiters.update_recruiter_profile` | Update profile | Implemented, frontend unused |
| GET | `/api/recruiters/me/jobs` | Own jobs | Recruiter | `recruiters.recruiter_jobs` | Find jobs | Implemented |
| GET | `/api/recruiters/me/applications` | Own applicants | Recruiter | `recruiters.recruiter_applications` | Find apps/users/profile | Implemented |
| PUT | `/api/recruiters/me/applications/{application_id}` | Review application | Recruiter | `recruiters.review_application` | Update app | Implemented, frontend unused |
| PUT | `/api/resumes` | Save resume text | Job seeker | `resumes.save_resume` | Update profile | Implemented, frontend unused |
| GET | `/api/resumes` | Get resume text | Job seeker | `resumes.get_resume` | Find profile | Implemented, frontend unused |

### Node/Vercel

| Method | Endpoint | Purpose | Status |
|---|---|---|---|
| POST | `/api/jobs` | Jooble search | Implemented in `api/jobs.js`; route collision with FastAPI create job |
| POST | `/api/jobs/*` | Vite local middleware Jooble search | Implemented in `vite.config.js`; intercepts all POST paths under `/api/jobs` |

## 18. Frontend-to-Backend Integration Map

| Frontend call | Backend route | Actual integration |
|---|---|---|
| `api.register` | `/api/auth/register` | Connected |
| `api.login` | `/api/auth/login` | Connected |
| `api.logout` | `/api/auth/logout` | Connected |
| `api.me` | `/api/users/me` | Connected |
| `api.createJob` | `/api/jobs` POST | Connected to FastAPI when `VITE_API_BASE_URL` is set |
| `api.updateJob` | `/api/jobs/{id}` PUT | Connected |
| `api.closeJob` | `/api/jobs/{id}/status` PATCH | Connected |
| `api.deleteJob` | `/api/jobs/{id}` DELETE | Connected |
| `api.recruiterProfile` | `/api/recruiters/me` | Connected |
| `api.recruiterJobs` | `/api/recruiters/me/jobs` | Connected |
| `api.recruiterApplicants` | `/api/recruiters/me/applications` | Connected |
| `api.recruiterPublishedJobs` | `/api/jobs?source=recruiter` | Connected |
| `api.applyForJob` | `/api/applications` POST | Connected |
| `api.seekerApplications` | `/api/applications` GET | Connected |
| `api.adminDashboard` | `/api/admin/dashboard` | Connected |
| `api.adminUsers` | `/api/admin/users` | Connected |
| `api.adminJobs` | `/api/admin/jobs` | Connected |
| `api.adminApplications` | `/api/admin/applications` | Connected |
| `api.searchJobs` | `/api/jobs/search` POST | Connected to FastAPI in configured local setup |
| `api.profile` | `/api/users/me/profile` | Defined but unused |
| Saved-job API | `/api/saved-jobs` | No frontend call |
| Resume API | `/api/resumes` | No frontend call |
| Application update API | `/api/applications/{id}` | No frontend call |
| Recruiter review API | `/api/recruiters/me/applications/{id}` | No frontend call |

## 19. Static Data and Hardcoded Values

- `pages.jsx`: `SAMPLES`, `STEPS`, `FAQ`, project stack, team, and product specifications.
- `main.jsx`: `example` sample résumé/job pair and `terms` skill dictionary.
- `career.js`: `SKILL_TERMS`, section headings, title patterns.
- `ranking.js`: default score weights and category rules.
- `pages.jsx`: status list `Saved`, `Applied`, `Interview`, `Offer`, `Rejected`.
- `saved-jobs.js`: status list includes `Planning to Apply`.
- `platform.jsx`: role values and form defaults.
- `public/encoder.bin` and `public/vocab.json`: static pretrained model assets.

The compatibility score is not static; it is calculated from the current profile and current job text.

## 20. Fake, Mock and Placeholder Functionality

- No hardcoded compatibility result is used in the analyzer.
- `pages.jsx` preview samples are static demonstration data, clearly shown as product preview.
- The local dashboard's application pipeline is based on local status values, not real application records.
- The Home FAQ's claim that saved jobs/application statuses are persisted through MongoDB is false.
- `pages.jsx` architecture claims MongoDB persistence for reports and statuses, but reports/statuses are local only.
- `dist/` is generated output, not a second implementation.

## 21. Missing and Empty Endpoints

- No backend endpoint for analysis history.
- No backend endpoint for current résumé analysis result.
- No backend endpoint for external Jooble job persistence.
- No backend endpoint for user-specific local dashboard synchronization.
- No frontend call to the existing saved-job, resume, notification, or application-update endpoints.
- No frontend route for password reset or email verification.
- No endpoint for refresh tokens.
- No endpoint for account deletion.
- No endpoint for recruiter profile verification.
- No endpoint for application status history; only current status is stored.

## 22. Broken Buttons, Forms and Interactions

| Interaction | Current behavior | Problem |
|---|---|---|
| Save report | Toggles local flag and writes localStorage | Storage write failure is silent |
| Local saved job status | Updates local status | Not a real application submission |
| Recruiter applicant status | Applicant list only | No UI control for backend review endpoint |
| Job-seeker application status | Application list only | No UI control for backend update endpoint |
| Admin suspend/moderate | Read-only dashboard | Backend controls exist but UI does not expose them |
| Recruiter profile update | No frontend form | Backend endpoint exists but is unused |
| Resume save | No frontend control | Backend endpoint exists but is unused |
| `api.profile` | Defined in client | Never called |
| `api.discoverJobs` | Defined in client | Never called |
| `api.saved-jobs` | Not defined in client | Backend endpoint disconnected |

## 23. Security and Authorization Issues

### Positive controls

- Passwords are bcrypt-hashed with 12 rounds.
- Session JWT is signed with HS256 and verified with the configured secret.
- Cookies are HTTP-only and `SameSite=Lax`.
- Protected endpoints use role dependencies.
- Ownership filters are present for recruiter jobs and user applications.
- Admin user listing excludes `passwordHash`.

### Issues

- No refresh-token rotation or revocation.
- JWT role is present in the token but database role is used by `current_user`; good.
- `current_user` does not catch missing `sub`, so a correctly signed malformed token can produce a 500.
- Auth rate limiting is process-local and not distributed.
- No explicit CSRF token. SameSite=Lax reduces risk for cross-site POST but is not a complete CSRF strategy.
- `emailVerified` is set false and never enforced.
- The session secret and database URI are required at runtime but errors are not presented as explicit configuration errors.
- Local report/saved-job data is shared by browser, not user; this is a privacy/isolation issue.

## 24. Workflow and Industry Standard Violations

1. A guest is allowed to save a job, but the save is browser-local and not account-backed. This is acceptable for temporary local behavior, but the UI does not clearly state that it is not synchronized.
2. A registered user can see local reports/saved jobs created by another account or guest on the same browser.
3. Analyzer history is not associated with a user.
4. Resume text is not persisted by the frontend.
5. The dashboard's "application tracking" is only status labels in localStorage.
6. Applying to a Jooble job is an external link, not a platform application.
7. The frontend does not expose recruiter review or job-seeker status updates.
8. `pages.jsx` claims MongoDB persistence that the current frontend does not implement.
9. No application status history exists.
10. No server-side resume analysis history exists.

## 25. Error Handling and Validation

### Implemented positively

- FastAPI Pydantic schemas validate registration, login, jobs, and application updates.
- `api.js` converts API error payloads into readable messages.
- Jooble service handles timeout, 429, invalid JSON, and network errors.
- Frontend loading/error states exist in analyzer and discovery.

### Gaps

- `main.jsx` silently ignores `localStorage.setItem` errors.
- `main.jsx` silently resets malformed `cmHistory` JSON.
- `profiles.update_profile` uses Pydantic defaults, so omitted fields may be reset.
- `auth.register` is not transactional: profile insert failure can leave a user.
- `current_user` has incomplete malformed-token handling.
- `data.saved_jobs` returns raw Mongo documents, including `_id` and `userId`.
- MongoDB runtime errors are not consistently converted to 503/400 responses.
- No frontend error is shown for `RecruiterTools` profile load failure in `Promise.allSettled`.

## 26. Testing and Verification Results

| Check | Result |
|---|---|
| `npm test` | PASS: 11 Node tests |
| `npm run build` | PASS after `npm ci` |
| Direct model inference | PASS: strong, confidence 78.3 |
| Python backend tests | NOT RUN: backend dependency installation was denied by the sandbox |
| MongoDB connectivity | NOT VERIFIED |
| Live Jooble API | NOT VERIFIED |
| Browser UI interaction | NOT VERIFIED |
| PDF extraction in browser | NOT VERIFIED |
| FastAPI runtime/API calls | NOT VERIFIED |

No test result was invented. Backend test files were inspected, but not executed.

## 27. Critical Issues

### C-01 — Account state and local career data are not isolated

- **Feature/module:** local history/saved jobs
- **Exact path:** `main.jsx`, `saved-jobs.js`, `platform.jsx`
- **Relevant function:** `App`, `createSavedJobsStore`, `Account`
- **Current behavior:** `cmHistory` and `cmSavedJobs` are global browser keys with no user ID.
- **Expected behavior:** account-specific data should be scoped by authenticated user or explicitly local-only.
- **Why problem:** Another account or guest on the same browser can see another user's local reports/saved jobs.
- **Severity:** Critical
- **Recommended solution:** Namespace storage by user ID, clear on account switch, or migrate to account-backed database endpoints.

### C-02 — UI claims MongoDB persistence that does not exist for reports/statuses

- **Feature/module:** Home FAQ and project specification
- **Exact path:** `pages.jsx`
- **Relevant component:** `FAQ`, `Home`
- **Current behavior:** FAQ says saved jobs/application statuses are persisted through MongoDB.
- **Expected behavior:** UI should describe actual browser-local persistence.
- **Why problem:** Users are misled about permanence and account ownership.
- **Severity:** Critical
- **Recommended solution:** Replace claims with accurate local-storage language or connect the frontend to backend saved-job/application APIs.

### C-03 — Frontend deployment and backend API routes are not one coherent deployment

- **Feature/module:** FastAPI client and Node/Vercel job proxy
- **Exact path:** `api.js`, `api/jobs.js`, `vite.config.js`, `backend/main.py`
- **Relevant function:** `apiRequest`, `api.searchJobs`, `handler`
- **Current behavior:** Account calls target `VITE_API_BASE_URL`; Vercel's Node handler only handles `/api/jobs`, while frontend search calls `/api/jobs/search`.
- **Expected behavior:** one deployment configuration should expose all required API paths.
- **Why problem:** A frontend-only Vercel deployment cannot provide the account system or `/api/jobs/search` route.
- **Severity:** Critical
- **Recommended solution:** Deploy FastAPI at a stable origin and configure `VITE_API_BASE_URL`, or provide matching serverless routes for every frontend API call.

## 28. Major Issues

### M-01 — Resume server save/get endpoints are disconnected

- **Feature/module:** resume persistence
- **Exact path:** `backend/routers/resumes.py`, `api.js`, `main.jsx`
- **Current behavior:** Backend can save text in a profile, but frontend never calls it.
- **Expected behavior:** authenticated resume text should be saved and retrieved.
- **Why problem:** Resume history and account resume persistence do not exist.
- **Severity:** High
- **Recommended solution:** Add frontend resume API calls and connect them to Account/Analyzer.

### M-02 — Backend saved-job endpoints are disconnected

- **Feature/module:** saved jobs
- **Exact path:** `backend/routers/data.py`, `api.js`, `main.jsx`
- **Current behavior:** Saved jobs exist only in `cmSavedJobs`.
- **Expected behavior:** logged-in user saves should persist in MongoDB.
- **Why problem:** Saved jobs are not account-owned or synchronized.
- **Severity:** High
- **Recommended solution:** Add saved-job API client methods and migrate local records with explicit user consent.

### M-03 — External Jooble jobs cannot be submitted as platform applications

- **Feature/module:** application flow
- **Exact path:** `discover.jsx`, `backend/routers/data.py`
- **Current behavior:** External jobs use an Apply Now link; backend apply accepts only recruiter jobs.
- **Expected behavior:** a platform application should be associated with a job record.
- **Why problem:** The external application does not appear in application history.
- **Severity:** High
- **Recommended solution:** Persist external job identity before applying, or clearly define external links as out-of-platform.

### M-04 — No server-side analysis history

- **Feature/module:** resume analysis history
- **Exact path:** `main.jsx`, `backend/routers/*`
- **Current behavior:** Reports are stored in `cmHistory`.
- **Expected behavior:** authenticated users should have server-backed analysis history.
- **Why problem:** History is lost on browser-data removal and is not user-isolated.
- **Severity:** High
- **Recommended solution:** Add analysis-result model and endpoints; sync only for authenticated users.

### M-05 — Local storage failures are hidden

- **Feature/module:** report persistence
- **Exact path:** `main.jsx`
- **Relevant function:** `store`
- **Current behavior:** `localStorage.setItem` exceptions are swallowed.
- **Expected behavior:** persistence failure should be surfaced.
- **Why problem:** UI can appear to save a report that will not survive reload.
- **Severity:** High
- **Recommended solution:** Return/throw storage errors and display a persistent warning.

### M-06 — `source=jooble` discovery never returns persisted external jobs

- **Feature/module:** job discovery
- **Exact path:** `backend/routers/jobs.py`
- **Relevant function:** `discover`
- **Current behavior:** It queries MongoDB jobs for `source: "jooble"`, but search endpoint does not persist external jobs.
- **Expected behavior:** a source filter should return external jobs if intended.
- **Why problem:** `/api/jobs?source=jooble` is an empty/unusable path.
- **Severity:** Medium
- **Recommended solution:** Persist external jobs or remove/disable the source filter.

### M-07 — Registration is not transactional

- **Feature/module:** account registration
- **Exact path:** `backend/routers/auth.py`
- **Relevant function:** `register`
- **Current behavior:** User insert and profile insert are separate operations.
- **Expected behavior:** account creation should be atomic.
- **Why problem:** A profile insert failure leaves an authenticated-capable user without a profile.
- **Severity:** Medium
- **Recommended solution:** Use a MongoDB transaction or compensation logic.

### M-08 — Profile uniqueness is not enforced

- **Feature/module:** profiles
- **Exact path:** `backend/database.py`, `backend/routers/auth.py`
- **Current behavior:** `userId` profiles have no unique index.
- **Expected behavior:** one profile per user.
- **Why problem:** Duplicate profiles can be created by races or manual operations.
- **Severity:** Medium
- **Recommended solution:** Create unique indexes for `job_seeker_profiles.userId` and `recruiter_profiles.userId`.

### M-09 — Job deletion leaves orphaned application/saved records

- **Feature/module:** recruiter job deletion
- **Exact path:** `backend/routers/jobs.py`
- **Relevant function:** `delete_job`
- **Current behavior:** Delete removes only the job.
- **Expected behavior:** references should be removed or retained as immutable history.
- **Why problem:** Saved/application records can point to nonexistent jobs.
- **Severity:** Medium
- **Recommended solution:** Use soft deletion, cascade cleanup, or snapshot job details.

### M-10 — Update-profile omitted fields may reset

- **Feature/module:** profile update
- **Exact path:** `backend/schemas.py`, `backend/routers/profiles.py`
- **Relevant function:** `ProfileUpdate`, `update_profile`
- **Current behavior:** Default list fields are included in `payload.dict(exclude_none=True)`.
- **Expected behavior:** omitted fields should remain unchanged.
- **Why problem:** Partial profile updates can erase skills/education/experience/projects.
- **Severity:** Medium
- **Recommended solution:** Use `exclude_unset=True` and explicit PATCH semantics.

### M-11 — Recruiter review UI is missing

- **Feature/module:** recruiter applicant review
- **Exact path:** `platform.jsx`, `backend/routers/recruiters.py`
- **Current behavior:** Backend endpoint exists; frontend only shows name/status.
- **Expected behavior:** recruiter can update status and notes.
- **Why problem:** Application tracking cannot be completed by recruiter.
- **Severity:** Medium
- **Recommended solution:** Add status/notes controls and call review endpoint.

### M-12 — Job-seeker status-update UI is missing

- **Feature/module:** application tracking
- **Exact path:** `platform.jsx`, `backend/routers/data.py`
- **Current behavior:** Backend update endpoint exists; frontend list is read-only.
- **Expected behavior:** user can update application status and notes.
- **Why problem:** Backend status workflow is disconnected.
- **Severity:** Medium
- **Recommended solution:** Add status/notes controls and call update endpoint.

### M-13 — Local status values disagree

- **Feature/module:** application pipeline
- **Exact path:** `saved-jobs.js`, `pages.jsx`
- **Current behavior:** Saved store supports `Planning to Apply`, dashboard pipeline does not.
- **Expected behavior:** one status vocabulary should be used everywhere.
- **Why problem:** Pipeline totals omit or misclassify one status.
- **Severity:** Medium
- **Recommended solution:** Centralize status constants and include every status in dashboard pipeline.

### M-14 — Admin seed can falsely report success

- **Feature/module:** admin provisioning
- **Exact path:** `backend/seed_admin.py`
- **Relevant function:** `seed`
- **Current behavior:** Existing email with non-admin role is not changed; script says admin already exists.
- **Expected behavior:** seed should verify role/admin status.
- **Why problem:** Administrator provisioning can fail silently.
- **Severity:** Medium
- **Recommended solution:** If email exists, verify role and fail with an explicit actionable message.

### M-15 — Malformed signed token can cause 500

- **Feature/module:** authentication dependency
- **Exact path:** `backend/dependencies.py`
- **Relevant function:** `current_user`
- **Current behavior:** `payload["sub"]` is not guarded.
- **Expected behavior:** malformed token should return 401.
- **Why problem:** A signed token without `sub` can crash request handling.
- **Severity:** Medium
- **Recommended solution:** Validate required claims and catch `KeyError/TypeError`.

### M-16 — Auth rate limit is process-local

- **Feature/module:** authentication security
- **Exact path:** `backend/rate_limit.py`
- **Current behavior:** Attempts are held in an in-memory dictionary.
- **Expected behavior:** distributed deployments should share rate-limit state.
- **Why problem:** Multiple workers/processes bypass the limit.
- **Severity:** Medium
- **Recommended solution:** Use Redis or another shared store.

## 29. Minor Issues

### L-01 — API response shapes are inconsistent

- **Feature/module:** API contracts
- **Exact path:** `backend/routers/data.py`, `backend/routers/profiles.py`
- **Current behavior:** Some endpoints return raw Mongo documents; others return normalized objects.
- **Expected behavior:** Stable public response schemas.
- **Why problem:** Frontend and future clients cannot rely on consistent fields.
- **Severity:** Low
- **Recommended solution:** Define response models and remove internal fields.

### L-02 — Frontend API client omits existing backend endpoints

- **Feature/module:** API client
- **Exact path:** `api.js`
- **Current behavior:** Resume, saved jobs, notifications, review/update endpoints are not exposed.
- **Expected behavior:** API client should mirror used backend features.
- **Why problem:** Existing functionality remains disconnected.
- **Severity:** Low
- **Recommended solution:** Add typed methods only for endpoints that are intended to be used.

### L-03 — Account form login password minimum differs from backend

- **Feature/module:** login validation
- **Exact path:** `platform.jsx`, `backend/schemas.py`
- **Current behavior:** Frontend requires 8 characters; backend allows 1.
- **Expected behavior:** Validation rules should match.
- **Why problem:** Inconsistent contract and confusing behavior.
- **Severity:** Low
- **Recommended solution:** Align frontend/backend minimum length.

### L-04 — `emailVerified` is unused

- **Feature/module:** registration
- **Exact path:** `backend/routers/auth.py`, `backend/dependencies.py`
- **Current behavior:** User gets `emailVerified: false`, but login does not check it.
- **Expected behavior:** Either enforce verification or remove the field.
- **Why problem:** The field implies functionality that does not exist.
- **Severity:** Low
- **Recommended solution:** Implement verification or remove misleading state.

### L-05 — Admin moderation controls are absent in UI

- **Feature/module:** admin dashboard
- **Exact path:** `platform.jsx`, `backend/routers/admin.py`
- **Current behavior:** UI reads metrics/users/jobs/apps only.
- **Expected behavior:** Admin should be able to suspend users and moderate jobs.
- **Why problem:** Backend capabilities are unused.
- **Severity:** Low
- **Recommended solution:** Add admin action controls.

## 30. Recommended Improvements

1. Decide whether localStorage is an intentional guest-only mode or a temporary migration path.
2. Scope local history/saved jobs by user and clearly display local-only status.
3. Add account-backed resume, analysis-history, and saved-job endpoints.
4. Add external-job persistence or explicitly remove external application expectations.
5. Unify FastAPI and Node Jooble implementations behind one deployment contract.
6. Add unique profile indexes and MongoDB transactions/compensation.
7. Add application status/notes controls to both recruiter and job-seeker dashboards.
8. Add admin moderation controls.
9. Define stable response schemas and remove internal Mongo fields.
10. Add backend integration tests using an in-memory/mock database.
11. Add browser-level tests for analyzer, discovery, account, refresh, and logout.
12. Add refresh tokens or clearly document the 7-day JWT session model.
13. Implement email verification or remove the field.
14. Add password reset.
15. Align validation constants and status constants across frontend/backend.

## 31. Missing Features

- Account-linked resume history.
- Account-linked analysis history.
- Account-linked saved jobs.
- Real application tracking for external Jooble jobs.
- Recruiter status review UI.
- Job-seeker application status update UI.
- Admin moderation UI.
- Email verification.
- Password reset.
- Refresh token/rotation.
- Application status history.
- Notification UI.
- Cross-device persistence for analyzer reports.
- Server-side resume parsing/extraction.
- External job persistence and deduplication in MongoDB.

## 32. Final System Assessment

RoleSync has a strong local analyzer and a meaningful, tested rule-based job-ranking engine. The browser model is genuinely implemented and directly executable. The frontend build and Node test suite pass.

The repository also contains a substantial FastAPI/MongoDB account platform. The account backend has authentication, role checks, recruiter job CRUD, applications, and admin endpoints. However, it was not runtime-verified in this environment.

The main architectural weakness is that the analyzer and account platform are separate. The UI presents a unified product, but reports, saved jobs, and application statuses in the main career experience are browser-only; account users do not receive account-linked versions of those records.

The project should not be described as a complete account-linked job portal until:

- local career data is either explicitly guest-only or synchronized to MongoDB;
- resume and analysis history have server persistence;
- saved jobs are account-owned;
- external job applications are clearly handled;
- frontend/backend deployment paths are unified;
- backend runtime and database behavior are verified.

## 33. Implementation Update — 2026-12-19

This section records the implementation started from `Ve-implementation.md`. It
does not change the audit findings above; it records the code that was added
after the audit.

### What changed

- Added a `career_profiles` MongoDB collection and account-owned profile CRUD.
- Added profile-scoped resume version storage with active-version selection.
- Added profile-scoped analysis history persistence.
- Added profile-scoped saved-job persistence and status updates.
- Added external application recording that is explicitly separate from platform applications.
- Added profile ownership validation to platform application submission.
- Added a default career profile during job-seeker registration.
- Added profile-scoped database indexes for saved jobs and applications.
- Added frontend career profile management, resume PDF/TXT upload, resume version
  activation/deletion, analysis history display, and legacy browser-data import.
- Added authentication gating for Analyzer, Discover Jobs, and Dashboard.
- Connected analysis completion to MongoDB when a career profile is active.
- Connected saved jobs and status changes to MongoDB.
- Added external application recording controls to job discovery.
- Added job-seeker application status controls.
- Added recruiter applicant review controls.
- Added admin account-status and job-moderation controls.
- Extracted resume PDF/TXT parsing into a shared `resume.js` module.

### New API endpoints

- `GET /api/career-profiles`
- `POST /api/career-profiles`
- `GET /api/career-profiles/{profile_id}`
- `PUT /api/career-profiles/{profile_id}`
- `DELETE /api/career-profiles/{profile_id}`
- `POST /api/career-profiles/{profile_id}/resume-versions`
- `GET /api/career-profiles/{profile_id}/resume-versions`
- `POST /api/career-profiles/{profile_id}/resume-versions/{version_id}/activate`
- `DELETE /api/career-profiles/{profile_id}/resume-versions/{version_id}`
- `POST /api/career-profiles/{profile_id}/analyses`
- `GET /api/career-profiles/{profile_id}/analyses`
- `DELETE /api/career-profiles/{profile_id}/analyses/{analysis_id}`
- `POST /api/career-profiles/{profile_id}/saved-jobs`
- `GET /api/career-profiles/{profile_id}/saved-jobs`
- `DELETE /api/career-profiles/{profile_id}/saved-jobs/{job_id}`
- `PATCH /api/career-profiles/{profile_id}/saved-jobs/{job_id}/status`
- `POST /api/career-profiles/{profile_id}/external-applications`

### Data relationships

```mermaid
erDiagram
  USERS ||--o{ CAREER_PROFILES : owns
  CAREER_PROFILES ||--o{ RESUME_VERSIONS : has
  CAREER_PROFILES ||--o{ ANALYSIS_RESULTS : has
  CAREER_PROFILES ||--o{ SAVED_JOBS : has
  CAREER_PROFILES ||--o{ APPLICATIONS : has
  USERS ||--o{ APPLICATIONS : submits
  JOBS ||--o{ APPLICATIONS : receives
```

### Verification performed

- `npm test`: 11 frontend tests passed.
- `npm run build`: production build completed successfully.
- `python -m compileall backend`: all backend modules compiled.
- `python -m pytest backend/tests -q`: 13 tests passed.
- FastAPI route registration check: 17 career-profile routes and 3 auth routes
  were present in the application route table.
- Direct browser-model inference was previously executed and produced a strong
  result with 78.3% confidence.

### Remaining verification and limitations

- Live MongoDB connectivity was not verified.
- Live Jooble connectivity was not verified.
- Browser-level interaction tests were not executed.
- A live FastAPI server could not be brought up in the current sandbox runtime,
  so HTTP endpoint execution remains unverified.
- The existing ML model, weights, vocabulary, and inference algorithm were not
  changed.
- The profile UI uses JSON textareas for complex education, experience,
  projects, certifications, and preferences. This is functional but not yet
  the final polished structured form.
- Application status history is not yet stored as a separate timeline.
- The profile archive operation is soft deletion; hard deletion is intentionally
  not performed.

### Run commands

Frontend:

```text
npm ci
npm run dev
npm test
npm run build
```

Backend:

```text
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --env-file .env --reload
python -m pytest backend/tests -q
```

The backend requires valid `MONGODB_URI`, `SESSION_SECRET`, and related
environment variables from `.env`.

## 34. RoleSync V4 Implementation

### V4 features implemented

- **Career gap analyzer:** profile and active-resume information are compared
  with pasted job requirements. The endpoint returns matching, missing,
  preferred, experience, education, coverage, and actionable recommendation
  data.
- **Personalized roadmaps:** generated from extracted missing skills and
  persisted in `career_roadmaps`. Milestones can be completed and annotated.
- **Resume evolution:** two owned resume versions can be compared against the
  same job description with the same deterministic requirement-coverage
  formula.
- **Job description intelligence:** pasted descriptions are parsed without
  Jooble. Required/preferred skills, experience, education, responsibilities,
  employment type, and keywords are extracted.
- **Application analytics:** user/profile-owned applications are grouped by
  status, source, compatibility range, company, role, resume version, and
  recorded missing skills.
- **Interview preparation:** deterministic, profile-based questions and
  answer feedback are persisted in `interview_sessions`.
- **Landing authentication actions:** Login and Create Account actions are
  available on the landing page.

### V4 architecture

```mermaid
flowchart LR
  UI[React account workspace] --> API[FastAPI intelligence router]
  API --> GAP[Deterministic gap engine]
  API --> ROAD[Roadmap engine]
  API --> COMP[Resume comparison engine]
  API --> JOB[Job description extractor]
  API --> APP[Application analytics]
  API --> INT[Interview template engine]
  GAP --> DB[(MongoDB)]
  ROAD --> DB
  COMP --> DB
  JOB --> DB
  APP --> DB
  INT --> DB
```

The existing browser BiLSTM remains unchanged. V4 does not call an external
LLM. Interview questions and feedback are explicitly deterministic fallbacks.

### V4 database collections

- `career_gap_analyses`
- `career_roadmaps`
- `resume_comparisons`
- `job_description_analyses`
- `interview_sessions`

Existing `applications` records now support `applicationSource`,
`resumeVersionId`, `compatibilityScore`, and `statusHistory`.

### V4 endpoints

- `POST /api/career-profiles/{profile_id}/gap-analysis`
- `POST /api/career-profiles/{profile_id}/roadmaps`
- `GET /api/career-profiles/{profile_id}/roadmaps`
- `PATCH /api/career-profiles/{profile_id}/roadmaps/{roadmap_id}/milestones/{milestone_id}`
- `POST /api/career-profiles/{profile_id}/resume-comparison`
- `POST /api/career-profiles/{profile_id}/job-intelligence`
- `GET /api/career-profiles/{profile_id}/application-analytics`
- `POST /api/career-profiles/{profile_id}/interviews`
- `GET /api/career-profiles/{profile_id}/interviews/{session_id}`
- `POST /api/career-profiles/{profile_id}/interviews/{session_id}/answers`

### V4 verification

- `npm test`: 11 frontend tests passed.
- `npm run build`: production build passed.
- `python -m compileall backend`: passed.
- `python -m pytest backend/tests -q`: 17 tests passed.
- FastAPI route registration was inspected; V4 routes were present.
- Live MongoDB, Jooble, and browser-level workflows remain unverified.

### V4 limitations

- Gap analysis uses the deterministic V4 engine unless a compatibility score
  is supplied. The existing browser BiLSTM is not called from the backend.
- Job-description review/correction is currently a manual input workflow;
  extracted fields are displayed but not yet edited through a separate
  structured review form.
- Interview feedback is template-based and not LLM-generated.
- Application analytics are descriptive and include a small-sample warning.
- The V4 UI is integrated in the authenticated account workspace, but browser
  end-to-end interaction was not executed.

## 35. RoleSync V5 Navigation and User Flow

### Public experience

- `/` renders the product landing page.
- `/login` and `/register` render the authentication experience.
- The public navbar contains only Home and Login.
- An authenticated visitor sees Dashboard instead of Login.
- The primary landing CTA goes to registration.

### Authenticated application

- `/dashboard` is the first authenticated screen.
- Job seekers receive candidate navigation:
  Dashboard, Career Profiles, Resume Analyzer, Job Discovery,
  Job Intelligence, Career Roadmap, Resume Evolution, Applications,
  and Interview Preparation.
- Recruiters receive Dashboard and Recruiter Tools.
- Administrators receive Dashboard and Admin Tools.
- Desktop uses a sidebar; mobile uses a collapsible drawer.
- The header shows the current page and active career profile selector.

### Routing and authentication

- Browser History API routing is implemented in `main.jsx`.
- Authentication is checked through `GET /api/users/me`.
- Protected routes redirect unauthenticated users to `/login`.
- Role mismatch redirects to `/dashboard`.
- Successful login and registration redirect to `/dashboard`.
- Logout calls `POST /api/auth/logout`, clears account state, and redirects to `/`.
- Unknown routes render a not-found page.

### Dashboard

The authenticated dashboard uses real account data:

- active profile;
- active resume version;
- latest saved analysis;
- roadmap milestone progress;
- saved job count;
- application count;
- empty-state calls to action.

### V5 verification

- `npm test`: 11 frontend tests passed.
- `npm run build`: production build passed.
- `python -m compileall backend`: passed.
- `python -m pytest backend/tests -q`: 17 tests passed.
- Browser-level login/logout, route refresh, mobile drawer, and role-navigation
  workflows remain unverified.

## 36. RoleSync V5.1 Authentication Loading Fix

### Root cause

The V5 router performed an initial `GET /api/users/me` session check with no
timeout. The public login page also performed a second session check through
`Account`. Login success updated the router state, but the older initial
session request could still complete later and overwrite the newer login
result. The initial request also had no abort/timeout, so it could remain
pending indefinitely and leave the route in the "Opening your dashboard"
state.

### Fix implemented

- Added explicit authentication states: `loading`, `authenticated`, and
  `unauthenticated`.
- Added a generation-based auth lifecycle so a stale session check cannot
  overwrite a newer login.
- Prevented concurrent session checks.
- Removed the duplicate session check from the public login/register page.
- Login and registration now use the user returned by the auth endpoint
  immediately.
- Added request timeout handling and HTTP status-aware `ApiError`.
- Added a retry action for session verification connection failures.
- Separated dashboard sections so profile, resume, analysis, roadmap, saved
  job, and application requests load independently.

### Verification

- `npm run build`: passed.
- `npm test`: 16 tests passed, including timeout, stale-session, concurrent
  session-check, and expired-session cases.
- `python -m compileall backend`: passed.
- `python -m pytest backend/tests -q`: 17 tests passed.
- `git diff --check`: passed.

Real browser login/logout and live backend cookie behavior remain unverified.

## 37. RoleSync V5.2 Fresh MongoDB Testing Environment

### Database configuration

- Testing database: `rolesync-dashboard-testing`
- Existing MongoDB connection string: retained in `MONGODB_URI`
- Database selection: `MONGODB_DATABASE=rolesync-dashboard-testing`
- Legacy database: `careermatch` remains untouched and recoverable by setting
  `MONGODB_DATABASE=careermatch`
- The backend does not migrate or copy legacy accounts.

### Actual collections initialized

The current architecture uses these collection names:

- `users`
- `job_seeker_profiles`
- `recruiter_profiles`
- `career_profiles`
- `resume_versions`
- `analysis_results`
- `saved_jobs`
- `applications`
- `jobs`
- `notifications`
- `admin_logs`
- `career_gap_analyses`
- `career_roadmaps`
- `resume_comparisons`
- `job_description_analyses`
- `interview_sessions`

The V5.2 requested names map to existing collections rather than creating
duplicates:

- profiles → `career_profiles`
- resumes → `resume_versions`
- analysis_history → `analysis_results`
- roadmaps → `career_roadmaps`

### Initialization behavior

`backend.database.ensure_collections()` creates missing collections before
indexes are established. `backend.main.lifespan` now awaits database
initialization before the FastAPI application accepts requests.

Required indexes include:

- unique user email;
- unique external-job source/external ID;
- profile-scoped saved jobs and applications;
- profile/date indexes for resume versions, analyses, gap analyses, roadmaps,
  resume comparisons, job-description analyses, and interview sessions;
- recruiter job/status and application recruiter/status indexes.

### Verification

- `npm run build`: passed.
- `npm test`: 16 tests passed.
- `python -m compileall backend`: passed.
- `python -m pytest backend/tests -q`: 18 tests passed.
- `git diff --check`: passed.
- `settings.mongodb_database` was verified as
  `rolesync-dashboard-testing`.
- Live MongoDB connection and real registration/login workflow were attempted
  but did not complete in the sandbox; the database remains unverified over
  live Atlas.

## 38. RoleSync V5.3 Admin Authentication Fix

### Exact root cause

The shared `/dashboard` path was included in the job-seeker-only route set.
The role guard therefore treated an authenticated admin as a job-seeker
route mismatch and redirected `/dashboard` to `/dashboard` repeatedly.
The route rendered "Opening your dashboard…" while the effect attempted the
same redirect. This was a routing bug, not an indefinitely slow request.

The admin dashboard also performed a duplicate `/api/users/me` session check
inside `Account`, even though the router already validated the session.

### Fix implemented

- Split shared dashboard routing from job-seeker feature routes.
- Added a testable `roleMismatch()` guard.
- Allowed `/dashboard` for admin, recruiter, and job-seeker roles.
- Passed the already-authenticated admin user into `Account`.
- Disabled duplicate session checks in the authenticated shell.
- Loaded admin metrics, users, jobs, and applications independently.
- Added safe admin seeder repair for missing fields.
- Preserved existing password hashes and valid account fields.
- Refused to convert a non-admin email to admin.
- Added login diagnostics and malformed-session subject validation.
- Added clear handling for missing password hash or role.

### Admin seeder behavior

The seeder:

- normalizes `ADMIN_EMAIL`;
- creates a complete admin document when no account exists;
- repairs only missing fields when an admin account exists;
- preserves an existing password hash;
- preserves existing `createdAt`;
- preserves valid account status and email-verification values;
- verifies the saved document;
- refuses a non-admin account with the configured email.

### V5.3 verification

- `npm run build`: passed.
- `npm test`: 20 tests passed.
- `python -m compileall backend`: passed.
- `python -m pytest backend/tests -q`: 21 tests passed.
- `git diff --check`: passed.

Live admin login, MongoDB document inspection, and browser dashboard refresh
remain unverified because the sandbox could not complete the Atlas connection.

## 39. RoleSync V6 Admin Control Panel

### Root causes addressed

- `/dashboard` and `/admin` previously rendered the same account dashboard.
- Admin navigation was generic and did not expose distinct management
  workflows.
- The admin dashboard used one blocking Promise and did not separate overview,
  user, job, and application data.
- No protected endpoints existed for user/recruiter/job/application
  management, analytics, audit logs, or settings.

### V6 pages

- `/dashboard`: database-backed admin overview.
- `/admin`: user-management workspace.
- `/admin/users`: search/filter/sort/paginate users, view details, activate,
  suspend, or soft-delete accounts.
- `/admin/recruiters`: recruiter profiles, job/application counts.
- `/admin/jobs`: search/filter/paginate jobs, view details, moderate or
  soft-delete listings.
- `/admin/applications`: search/filter/paginate platform applications.
- `/admin/analytics`: real role, status, registration, posting, application,
  and recruiter activity counts.
- `/admin/audit-logs`: paginated administrative activity.
- `/admin/settings`: supported maintenance/registration/job-posting settings.

### V6 backend endpoints

- `GET /api/admin/overview`
- `GET /api/admin/users`
- `GET /api/admin/users/{user_id}`
- `DELETE /api/admin/users/{user_id}`
- `GET /api/admin/recruiters`
- `GET /api/admin/recruiters/{recruiter_id}`
- `GET /api/admin/jobs`
- `GET /api/admin/jobs/{job_id}`
- `DELETE /api/admin/jobs/{job_id}`
- `GET /api/admin/applications`
- `GET /api/admin/analytics`
- `GET /api/admin/audit-logs`
- `GET /api/admin/settings`
- `PUT /api/admin/settings`

Existing status and moderation endpoints remain available.

### Safety policy

- User deletion is soft deletion (`accountStatus: deleted`) and preserves
  records.
- Admin accounts cannot delete themselves.
- The last active administrator cannot be deleted.
- Job deletion is soft deletion (`status: deleted`) and preserves application
  history.
- Audit logs record non-sensitive administrative actions.
- Password hashes and session data are excluded from admin responses.

### V6 verification

- `npm run build`: passed.
- `npm test`: 20 tests passed.
- `python -m compileall backend`: passed.
- `python -m pytest backend/tests -q`: 23 tests passed.
- `git diff --check`: passed.

Live MongoDB admin operations and browser workflow remain unverified in the
sandbox.
