# RoleSync Re-Audit — 20 December 2026

**Scope:** Current repository source, tests, build, and the available local runtime configuration. This is an inspection-only audit. No application source was changed.

## Executive summary

**Readiness: substantial prototype, not yet verified as a production-ready job portal.** The current code has moved well beyond the previous local-only analyzer: authenticated career profiles, resume versions, analysis history, saved jobs, external application records, recruiter/candidate workspaces, admin operations, and V4 career-intelligence endpoints are present. Frontend and backend unit suites pass, and the production frontend builds. The project still has a broken interview-session creation path, misleading resume-privacy language, a mismatch between model confidence and the persisted “compatibility score,” unfinished deployment integration, and dashboard data-quality issues. Live MongoDB, Jooble, full browser flows, and multi-account/role authorization were not verified.

| Severity | Current findings |
|---|---:|
| Critical | 0 confirmed |
| High | 3 |
| Medium | 11 |
| Low | 9 |

**Five most important findings**

1. `POST .../interviews` uses `user["__id"]` although authenticated users use `user["_id"]`; the interview-preparation session cannot be created (M-17, VERIFIED-CODE).
2. The public page says résumé content stays on the device, but saving a resume version sends extracted text to the API and stores it in MongoDB (M-18, VERIFIED-CODE).
3. Analysis persistence stores BiLSTM class confidence in `compatibility_score`; a highly confident *weak* prediction can be presented as a high match percentage (M-19, VERIFIED-RUN/CODE).
4. The candidate overview calculates completion from the legacy `job_seeker_profiles` document while the active profile editor writes `career_profiles`; its recent-application list also renders raw job IDs (M-20, VERIFIED-CODE).
5. Account-backed functionality depends on a separately deployed FastAPI origin. The Vercel/Vite Jooble handlers do not match the frontend’s `/api/jobs/search` query-string POST contract (C-03, VERIFIED-CODE; deployment itself UNVERIFIABLE).

**Improved:** account-owned career data and persistence, admin actions, recruiter review, candidate application status actions, seed-admin verification, malformed-token handling, and public-home route handling. The former missing-resume/history/saved-job/API issues are resolved or partly resolved through profile-scoped V4 endpoints.

**Still weak / got worse:** the public privacy wording is now inconsistent with server-side resume-version persistence; multiple old and new implementations remain; the account/API deployment has no verified end-to-end configuration; and V4 interview creation has a runtime-breaking owner-key typo. There is no evidence of a repository-level regression diff, so “got worse” refers to current behavior and claim accuracy, not a proven commit-to-commit regression.

## 1. Scorecard

| Area | Status | Confidence |
|---|---|---|
| Authentication | PARTIALLY WORKING | Code traced; only auth lifecycle unit tests and source checks |
| Résumé upload/storage | PARTIALLY WORKING | Client extraction and API persistence traced; browser/DB unverified |
| AI matching | PARTIALLY WORKING | Local model executed; not calibrated as a fit probability |
| Jobs | PARTIALLY WORKING | Internal + Jooble paths present; live Jooble unverified |
| Save | PARTIALLY WORKING | Profile-scoped Mongo path plus local fallback; DB unverified |
| Apply | PARTIALLY WORKING | Internal application and external-application recording paths; no live DB test |
| Dashboards | PARTIALLY WORKING | Real endpoints, but candidate metrics/data presentation defects |
| Recruiter | PARTIALLY WORKING | V7 CRUD/review/interview APIs and UI; end-to-end unverified |
| Admin | PARTIALLY WORKING | Admin operations and UI controls present; role checks traced only |
| Security | PARTIALLY WORKING | Password/JWT/ownership controls inspected; two-account testing unavailable |
| Data persistence | PARTIALLY WORKING | Mongo collections and owners present; live database unavailable |
| Frontend quality | WORKING for build; route interactions unverified | Vite build passed |
| Tests | PARTIALLY WORKING | 22 JS and 24 Python tests passed; not browser/integration coverage |

## 2. Changes since the last audit (R1–R6)

- **R1 — Behavior changed:** Yes. Compared with the prior `FLOW.md` audit, current code includes profile-scoped APIs, resume versions, account-backed analysis and saved-job records, external applications, V4 intelligence, and dedicated V7 role workspaces. This is verified against the current source and historical implementation notes; no commit-level diff was used to attribute when each change landed.
- **R2 — Handler/API payloads:** Most current V7 UI calls have corresponding backend routes and payload shapes. The new V7 recruiter review uses JSON to `/api/recruiter/applications/{id}`; legacy recruiter UI uses query parameters against `/api/recruiters/me/applications/{id}`, which its handler accepts. Frontend code also preserves local report writes and attempts remote writes. Live request/response behavior remains unverified.
- **R3 — Public links/routes:** `/`, `/login`, and `/register` are explicitly public. The active landing component is `pages.jsx` through `public-site.jsx`; `Get Started` and `Create account` go to registration and navbar Login goes to login. The prior unauthenticated `/` redirect defect is fixed in source: the public-route check precedes protected-route rendering. A guest `GET /api/users/me` returning 401 is expected session discovery, not proof the home route should redirect. Browser verification was blocked. The requested feature/how/privacy/FAQ/team anchor links are not present in the active navbar. `HomePage.jsx` contains a separate, unreferenced home implementation and should not be mistaken for the active page.
- **R4 — CSS/classes:** Build succeeds. Relevant app styles are imported from the active shell/components. An exhaustive JSX-class-to-CSS audit was not performed; no specific missing class was confirmed.
- **R5 — duplicate/orphan code:** `HomePage.jsx` is not imported by the active entry path; it duplicates marketing content and contains stale claims. There are also three Jooble paths (FastAPI, Vite middleware, and `api/jobs.js`) plus legacy profile/application APIs alongside profile-scoped APIs.
- **R6 — build:** `npm run build` passes. It reports CSS `@import` ordering and ignored `"use client"` directives in Lucide package files; neither is a build failure. `pages.jsx` imports React `useMemo`, and Lucide imports resolve in the successful build, so the prior `useMemo is not defined` runtime symptom is fixed in code.

## 3. Marketing-claim verification

| Claim | Verdict | Evidence |
|---|---|---|
| “Résumé processing stays in this browser” / résumé content stays on device | **PARTLY TRUE; wording is misleading** | `main.jsx` extracts PDF/TXT in the browser and the BiLSTM worker runs locally; ordinary analysis sends result fields/job description, not the résumé text. But `platform.jsx` calls `api.createResumeVersion` with `extracted_text`, and `backend/routers/career.py` stores it as `resume_versions.extractedText`. The user must be told clearly when a resume is uploaded to their account. No evidence that this text is logged. |
| “Every listing links back to its original posting” | **PARTLY TRUE** | Jooble normalization preserves `originalUrl`; internal RoleSync recruiter jobs are first-party listings and use RoleSync applications or optional `applicationUrl`. The exact “every listing” claim appears in unused `HomePage.jsx`, not the active landing component. |
| “Saved jobs and application statuses are stored so you can pick up where you left off” | **PARTLY TRUE** | Active account saves/statuses use profile-scoped Mongo endpoints and user/profile ownership. They can persist across logout and browsers when the same account/API/database are available. Legacy `cmHistory`/`cmSavedJobs` remain browser-global and local fallback can be used if profile selection/API persistence fails. A migration prompt imports those legacy browser records into whichever selected profile the user chooses; ownership cannot be inferred. |
| Compatibility score, matched skills, missing skills | **PARTLY TRUE** | There are two mechanisms: local BiLSTM binary classification with a confidence margin, and deterministic weighted ranking for discovered jobs. Keyword lists use a fixed dictionary; model confidence is not a calibrated probability of job fit. The analysis API currently records that confidence as `compatibility_score` (M-19). |
| Personalized roadmap, skill-gap insights | **PARTLY TRUE** | V4 derives gaps and roadmap milestones from profile/resume text and job description, persists records, and allows milestone updates. It is deterministic rule/skill extraction, not external AI; the feature’s end-to-end runtime was not tested. |
| Interview preparation | **FALSE for session creation in current code** | The endpoint generates deterministic questions, but uses the wrong owner key and raises before insertion (M-17). Answer feedback, if a session existed, is template/length/keyword-based, not an LLM assessment. |
| Jooble API key stays server-side | **TRUE by code** | The frontend calls the backend search route; the key is read from server settings and is not embedded in browser code. Live upstream behavior was not verified. |
| “Save jobs, update statuses and close skill gaps” | **PARTLY TRUE** | These functions exist for authenticated profiles; they are not all available in the guest flow and account persistence is not verified against a live database. |

## 4. Project overview and technology stack

RoleSync is a React SPA combining a browser-based résumé analyzer, job discovery, an authenticated FastAPI/MongoDB platform, and recruiter/candidate/admin workspaces.

| Layer | Current implementation |
|---|---|
| Frontend | React 19, Vite 7, Lucide React, Inter variable font |
| Client ML | Web Worker + Siamese BiLSTM inference (`model.js`, `worker.js`), `public/encoder.bin`, `public/vocab.json` |
| Résumé parsing | PDF.js selectable-text extraction and TXT `File.text()` in `resume.js` |
| API | FastAPI / Uvicorn, Motor, Pydantic |
| Database | MongoDB collections initialized/indexed in `backend/database.py` |
| Auth | bcrypt (12 rounds), HS256 JWT in HttpOnly cookie |
| Job provider | Jooble via FastAPI and duplicate Node/Vite/Vercel integrations |
| Tests | Node `node:test` and pytest |

## 5. Architecture and folder/file analysis

```mermaid
flowchart LR
  Browser[React SPA] --> Public[Public landing and auth]
  Browser --> Shell[Role workspaces]
  Shell --> API[FastAPI]
  Browser --> Worker[Local BiLSTM Web Worker]
  Worker --> Assets[encoder.bin and vocab.json]
  Browser --> Local[(localStorage legacy/cache)]
  API --> Mongo[(MongoDB)]
  API --> Jooble[Jooble API]
  Vite[Vite development middleware] -. alternate implementation .-> Jooble
  Vercel[api/jobs.js serverless handler] -. alternate implementation .-> Jooble
```

| Folder/file group | Purpose / observed status |
|---|---|
| `main.jsx`, `public-site.jsx`, `authenticated-shell.jsx`, `route-guard.js` | SPA entry, public shell, auth/role route selection, role workspace routing |
| `pages.jsx`, `HomePage.jsx` | Active landing + legacy local dashboard; `HomePage.jsx` is not imported from the entry path |
| `platform.jsx`, `role-workspaces.jsx`, `admin.jsx`, `intelligence.jsx` | Account/profile workflows and role-specific tools |
| `discover.jsx`, `career.js`, `ranking.js`, `model.js`, `worker.js`, `resume.js`, `saved-jobs.js` | Discovery, extraction, scoring, worker inference, local legacy data |
| `api.js` | Shared frontend HTTP client; includes profile, recruiter, candidate, and admin calls |
| `backend/routers/` | Auth, user/profile, jobs, career profiles, V4 intelligence, recruiter/admin and legacy data routes |
| `backend/schemas.py`, `security.py`, `dependencies.py`, `rate_limit.py`, `database.py` | Validation, JWT/password handling, role guards, rate limit, collections/indexes |
| `server/jooble.js`, `vite.config.js`, `api/jobs.js` | Duplicate Jooble service entry points; integration contracts differ |
| `test/`, `backend/tests/` | JS and Python tests; passing counts in section 23 |
| `public/`, `ml/` | Browser model assets and training-side assets/notebook |
| `docs/` | Historical implementation/audit notes and this report |
| `dist/`, `node_modules/`, `.venv/`, `.pytest_cache/` | Generated/dependency/runtime directories, not product source |
| `.env`, `.env.example`, `.gitignore` | Local secrets/config, example placeholders, ignore rules. `.env` values are intentionally not reproduced. |

## 6. Feature inventory and status

| Feature | Classification | Data/API path | Persistence / auth | Change vs prior audit |
|---|---|---|---|---|
| Public home/login/register | PARTIALLY WORKING | `PublicSite` → `Account` → `/api/auth/*` | Public UI; session API requires no prior auth | Public route regression fixed in code |
| Resume extraction | WORKING by code | PDF.js/TXT in browser | React state until saved; supported PDF must have selectable text | Improved |
| Resume versions | PARTIALLY WORKING | `CareerProfileWorkspace` → `/api/career-profiles/{id}/resume-versions` | Mongo text, user/profile-owned | New |
| Local BiLSTM result | PARTIALLY WORKING | `worker.js` → `model.js` | Model assets local; score semantics limited | Unchanged algorithm |
| Job discovery | PARTIALLY WORKING | published RoleSync jobs + FastAPI Jooble search → `rankJobs` | Search results temporary | More sources than baseline |
| Skill gap/job intelligence | PARTIALLY WORKING | `/gap-analysis`, `/job-intelligence` | Mongo records; deterministic extraction | New |
| Roadmap | PARTIALLY WORKING | `/roadmaps`, milestone PATCH | Mongo, profile-owned | New; derived from heuristics |
| Interview preparation | BROKEN | `/interviews`, `/answers` | Create path fails before insert | New defect |
| Analysis history | PARTIALLY WORKING | profile `/analyses` API | Mongo + legacy local cache | Fixed vs local-only |
| Saved jobs/status | PARTIALLY WORKING | profile `/saved-jobs` API | Mongo + local UI/fallback | Fixed vs local-only |
| External application record | PARTIALLY WORKING | `/external-applications` | Mongo; distinct from internal application | New |
| Internal applications | PARTIALLY WORKING | `/api/applications` | Mongo, job-seeker-owned | Status history and UI now present; live test unavailable |
| Recruiter workspace | PARTIALLY WORKING | `/api/recruiter/*`, `/api/jobs` | Recruiter-owned Mongo records | Improved |
| Admin workspace | PARTIALLY WORKING | `/api/admin/*` | Admin-only routes | Admin controls now present |
| Notifications | PARTIALLY WORKING | role-specific notification routes | Mongo if created; sources not fully traced | New UI/API coverage |
| Email verification/password reset/refresh | MISSING | No complete flow | `emailVerified` is not enforced; no refresh token | Unchanged |

## 7. Guest flow

```mermaid
flowchart TD
  G[Guest] --> Home[Public home]
  Home --> Register[Register/login]
  Home -->|No guest analyzer route| Gate[Protected app route redirects to login]
  Home --> GetStarted[/register]
  Gate --> Auth[JWT cookie session]
```

Current routing explicitly gates analyzer, discovery, and dashboards. The public home itself is not protected. Guest upload/analyze/save/apply and guest browsing of recruiter jobs are not exposed through the active router. The former local-only guest workflow described in `FLOW.md` is no longer the active navigation path.

## 8. Registered-user flow by role

```mermaid
flowchart LR
  Login[Login/register] --> Cookie[HttpOnly session cookie]
  Cookie --> Role{role}
  Role -->|job_seeker| Candidate[Candidate workspace]
  Role -->|recruiter| Recruiter[Recruiter workspace]
  Role -->|admin| Admin[Admin workspace]
  Candidate --> CP[Career profiles/resumes/analysis]
  Candidate --> Jobs[Discover/save/apply]
  Candidate --> V4[Gap/roadmap/interview]
  Recruiter --> Hiring[Jobs/applicants/interviews/company/analytics]
  Admin --> Control[Users/jobs/apps/settings/audit]
```

- **Job seeker:** registration inserts a legacy `job_seeker_profiles` record and a default `career_profiles` record; candidate profile/resume/analysis features use the latter. Internal applications reference user, job, recruiter, and optional career profile/resume version.
- **Recruiter:** registration inserts a recruiter profile. V7 workspace calls recruiter-specific overview, job, applicant, interview, company, notification and analytics routes. Job mutation filters include recruiter ownership.
- **Admin:** seeded out-of-band; admin routes require `admin`. Current UI includes user status, job moderation/deletion, analytics, settings and audit pages.
- **Persistence/session:** JWT cookie configured by `SESSION_DAYS` (default 7); no refresh or server-side revocation list. Login/session refresh, role redirects and logout are traced in code, not verified in a real browser/database.

## 9. Authentication and authorization

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant DB
  UI->>API: POST /api/auth/login
  API->>DB: Find user by normalized email
  API->>API: bcrypt verify + active role/status check
  API-->>UI: HttpOnly JWT cookie + user response
  UI->>API: Protected request with cookie
  API->>API: Verify HS256/expiry + load current DB user
  API->>API: require_role and owner-filtered operation
  API->>DB: Read/write user-owned record
```

| Action | Backend auth/role | UI-only? | Notes |
|---|---|---|---|
| Health, Jooble search, public job discovery/detail | None | No | Job detail restricted to published recruiter jobs |
| Register/login/logout | Public | No | Registration excludes admin role |
| `/api/users/me` | Any active account | No | Current account lookup |
| Career profile/resume/analysis/saved-job/intelligence routes | `job_seeker` + profile ownership | No | Owner filter uses `_id`/userId |
| Internal apply/list/update | `job_seeker`; application user ownership | No | Apply validates published recruiter job and optional profile/resume ownership |
| Recruiter job CRUD | `recruiter`; job recruiterId ownership | No | Detail/list routes have public/private distinctions |
| Recruiter application/interview/company routes | `recruiter`; recruiterId ownership | No | Applicant resume lookup also constrains applicant userId |
| Candidate/recruiter notifications | Correct role; notification userId | No | Mark-read only updates current user's records |
| Admin overview/users/recruiters/jobs/apps/analytics/audit/settings | `admin` | No | Sensitive operations guarded in backend |
| Local browser cache/import | No server route until imported | Yes | Browser data has no provenance/owner identifier |

**Controls verified in code:** bcrypt cost 12; HS256 and expiry validation; HttpOnly, SameSite=Lax cookie; `Secure` is configurable; active-account enforcement; role dependency; ownership filters; admin user output removes `passwordHash`; exact frontend CORS origin with credentials.

**Not verified:** direct requests across two accounts, another user’s profile/application IDs, wrong-role access, valid signed malformed claims, production cookie/CORS behavior, live suspension behavior, or CSRF behavior. No refresh flow or email verification exists. Auth rate limits are an in-process dictionary and can be bypassed across workers.

## 10. Résumé upload and analysis flow

```mermaid
sequenceDiagram
  participant User
  participant Browser
  participant Worker
  participant API
  participant Mongo
  User->>Browser: Select PDF/TXT
  Browser->>Browser: Extract selectable PDF text / TXT text
  Browser->>API: POST resume-version {extracted_text} (when saving profile resume)
  API->>Mongo: Insert resume_versions.extractedText
  Browser->>Worker: Resume text + job description (analysis)
  Worker->>Worker: Load local encoder/vocab; BiLSTM inference
  Worker-->>Browser: strong/weak + confidence
  Browser->>API: POST profile analysis (if profile selected)
  API->>Mongo: Insert analysis_results
```

PDF size limit is 5 MB; unsupported formats fail; scanned/image-only PDFs have no OCR path. The default local analyzer retains only current React input, but account resume-version creation sends the extracted text to the backend. Resume versions can be activated and non-active versions deleted; active versions are protected from deletion. No raw PDF upload path is shown in this flow; extracted text is the stored payload.

## 11. AI and matching

**Model:** static pretrained Siamese BiLSTM; no external model API. `model.js` tokenizes, maps unknown words to ID 1, takes up to 220 tokens per input, max-pools the two directional encodings, concatenates embeddings/differences/products, runs dense layers, and emits binary `strong` plus `sigmoid(abs(logit1-logit0))*100` confidence. That confidence is not a calibrated compatibility probability.

**Separate discovery ranker (`ranking.js`):**

| Component | Weight |
|---|---:|
| Fixed-dictionary technical-skill overlap | 35% |
| Experience compatibility | 25% |
| Token overlap (`intersection / max(token counts)`) | 20% |
| Education compatibility | 10% |
| Demonstrated/project skill overlap | 10% |

Candidate/job skill lists are derived from a fixed dictionary in `career.js`; the extractor does not semantically understand negation or distinguish required from preferred mentions. Experience uses year ratios and keyword rules; education checks degree text. Thus matching is a blend of real local neural inference and deterministic keyword/rule logic, not a single “AI score.”

**Three direct model cases and ranker check (VERIFIED-RUN):**

| Pair | Model output |
|---|---|
| Python/FastAPI résumé vs matching Python backend job | `strong: true`, confidence 55.1 |
| React résumé vs unrelated senior Python job | `strong: false`, confidence 96.9 |
| React résumé vs matching React job | `strong: true`, confidence 69.2 |

The ranker returned 82 for the React job, 72 for React internship, and 29 for unrelated Python backend job; matched/missing skills varied as expected. Neural labels varied plausibly, but the 96.9 value for a *weak* match demonstrates why confidence must not be stored/displayed as fit percentage. `platform.jsx` stores `item.confidence` in the analysis API’s `compatibility_score`.

V4 skill gap, roadmap, resume comparison and job-description extraction are deterministic. Interview questions and answer feedback are template/keyword/length rules; interview creation is blocked by M-17.

## 12. Job discovery flow

```mermaid
flowchart TD
  Profile[Career profile/resume] --> Query[Build title/skill queries]
  Query --> Internal[GET /api/jobs published recruiter jobs]
  Query --> External[POST /api/jobs/search Jooble]
  Internal --> Merge[Merge/dedupe/rank]
  External --> Merge
  Merge --> Card[Filter and display results]
  Card --> Save[Profile-scoped save]
  Card --> Apply[RoleSync apply or external application record]
```

Jooble credentials are read server-side; external search responses are not stored as job records. RoleSync jobs are Mongo-backed and have public detail routes. The frontend tries both search sources with `Promise.allSettled`; if at least one source succeeds, it displays available results. Live Jooble connectivity and source-link validity were not tested.

## 13. Save-job and application flows

```mermaid
flowchart LR
  Card[Job card] --> Save[Save]
  Save --> API[POST profile saved-jobs]
  API --> DB[(saved_jobs + job snapshot)]
  Card -->|Internal published job| Apply[POST /api/applications]
  Apply --> InternalDB[(applications)]
  Card -->|External listing| Record[POST external-applications]
  Record --> ExternalDB[(applications, external source)]
```

Internal platform application records validate job publication and optional owned profile/resume version. External application records are separate and retain URL/snapshot rather than pretending Jooble is a RoleSync job. Candidate can withdraw; recruiter can transition application status and create/manage interview records. Complete UI/API/DB continuity is source-traced, not live-tested. `main.jsx:saveJob` hardcodes `source: "jooble"` even for recruiter jobs; snapshots preserve the job but the source label is wrong (L-09).

## 14. Dashboards: real vs hardcoded data

- **Candidate V7:** `/api/candidate/overview` returns database counts and roadmap/application metrics. Defect: profile completion reads `job_seeker_profiles`, whereas profile editing writes `career_profiles`; recent applications are unsorted and `role-workspaces.jsx` displays `jobId` rather than the related job title (M-20).
- **Recruiter V7:** overview/analytics derive metrics from recruiter-owned jobs/applications. They load whole collections into process memory to count/sort and then query applicant names sequentially; no pagination for those overview routes (M-22).
- **Admin:** overview, users, jobs, applications, analytics, audit logs and settings use admin endpoints; lists support pagination in several views. Dashboard values are database-backed, not mock counters.
- **Legacy dashboard (`pages.jsx`):** derives local metrics from local report/saved-job state and has a status vocabulary missing `Planning to Apply`. The active authenticated V7 dashboard is separate; treat this as residual legacy behavior rather than the candidate dashboard’s source of truth.

## 15. Database architecture and relationships

```mermaid
erDiagram
  USERS ||--o{ CAREER_PROFILES : owns
  USERS ||--o| JOB_SEEKER_PROFILES : legacy-profile
  USERS ||--o| RECRUITER_PROFILES : has
  CAREER_PROFILES ||--o{ RESUME_VERSIONS : has
  CAREER_PROFILES ||--o{ ANALYSIS_RESULTS : has
  CAREER_PROFILES ||--o{ SAVED_JOBS : has
  USERS ||--o{ APPLICATIONS : submits
  JOBS ||--o{ APPLICATIONS : receives
  CAREER_PROFILES ||--o{ CAREER_GAP_ANALYSES : has
  CAREER_PROFILES ||--o{ CAREER_ROADMAPS : has
  CAREER_PROFILES ||--o{ RESUME_COMPARISONS : has
  CAREER_PROFILES ||--o{ JOB_DESCRIPTION_ANALYSES : has
  CAREER_PROFILES ||--o{ INTERVIEW_SESSIONS : has
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ ADMIN_LOGS : creates
  USERS ||--o{ RECRUITER_INTERVIEWS : schedules
```

Collections initialized: `users`, `job_seeker_profiles`, `recruiter_profiles`, `career_profiles`, `resume_versions`, `analysis_results`, `saved_jobs`, `applications`, `jobs`, `notifications`, `admin_logs`, `career_gap_analyses`, `career_roadmaps`, `resume_comparisons`, `job_description_analyses`, `interview_sessions`, `recruiter_interviews`, `platform_settings`.

Important fields are established by route payloads: user identity/role/status/hash; career profile contact/skills/education/experience/projects/preferences/status; resume version text/filename/profile/active flag; analysis result score/skills/job/result/metadata; saved-job source/snapshot/status; application user/job/recruiter/profile/resume/status/history; job owner/source/content/status; roadmap milestone arrays. `users.email` is unique; saved-job/application profile composite indexes are unique when `profileId` and `jobId` are strings. Career profile ownership and resume/analysis access are filtered by user. Profile collection owner uniqueness is not enforced; multiple career profiles are intentional.

Soft deletion: career profile DELETE archives; resume deletion disallows active versions. Recruiter job delete is hard delete and does not cascade application/saved records. Live index state and duplicate data were not inspected.

## 16. Data persistence: permanent vs temporary

| Data | Current storage | Persistence / owner |
|---|---|---|
| In-progress résumé/job description | React state | Temporary; lost on refresh |
| Browser model/vocabulary | Static public assets | Downloaded locally |
| Extracted resume version | Mongo `resume_versions.extractedText` | Persistent, user/profile-owned when explicitly saved |
| Analysis report | Mongo `analysis_results` when profile active; also local `cmHistory` | Server-backed account copy plus global legacy browser cache |
| Saved job/status | Mongo `saved_jobs` for active profile; legacy `cmSavedJobs` fallback | Server-backed when request succeeds; legacy local data is browser-global |
| Internal application/status history | Mongo `applications` | User/job/recruiter references; persistent |
| External application record | Mongo `applications` with external source/snapshot | Profile/user-owned |
| Jooble search response | API/React state | Temporary; not persisted as job |
| Session | HttpOnly JWT cookie | Expires by configured duration or logout |
| Roadmaps/gap analyses/interviews | Mongo feature collections | Persistent, but interview create is broken |

Legacy import requires confirmation and deletes `cmHistory`/`cmSavedJobs` after successful requests; source is hardcoded to `jooble` and no user provenance exists. Multi-record migration is not transactional: partial request success can leave some server records while local source data remains for retry.

## 17. API inventory

FastAPI route inventory was collected from route decorators. “Client” indicates a corresponding `api.js` method or component call; live HTTP behavior is not implied. Auth means backend requirement. Most JSON bodies use Pydantic schemas; query/path validation is called out where it affects behavior.

Success responses default to 200 unless the route is declared `status_code=201` (registration, job/profile/resume/analysis/saved-job/external-application/roadmap/comparison/job-intelligence/interview creation, and recruiter interview creation). Explicit error paths include 400, 401, 403, 404, 409, 422 validation, 429 auth throttling, and 502/503 provider/database configuration errors. Actual deployed status behavior was not verified.

| Method / endpoint | Purpose, handler, DB effect | Auth / validation | Frontend / status |
|---|---|---|---|
| `GET /api/health` | `main.health`; DB ping | Public | No dedicated UI; route present, live unverified |
| `POST /api/auth/register` | `auth.register`; user + recruiter/job-seeker/default career-profile inserts | Public; `RegisterRequest` | Used; source-connected |
| `POST /api/auth/login` | `auth.login`; user lookup | Public; email/password schema | Used; source-connected |
| `POST /api/auth/logout` | `auth.logout`; deletes cookie | Public | Used |
| `GET /api/users/me` | `profiles.me`; user + legacy job-seeker profile lookup | Active user | Used for session check |
| `PUT /api/users/me/profile` | `profiles.update_profile`; legacy profile update | Job seeker; `ProfileUpdate` | API method exists, active profile editor uses career-profile route instead |
| `POST /api/jobs/search` | `jobs.search_jobs`; Jooble request, no DB write | Public; `keywords` required query | Used; live upstream unverified |
| `GET /api/jobs` | `jobs.discover`; published job query | Public; source/keywords/location/limit | Used for internal recruiter listings |
| `GET /api/jobs/{job_id}` | `jobs.job_detail`; published recruiter job lookup | Public | Used for job detail |
| `POST /api/jobs` | `jobs.create_job`; insert job | Recruiter; `JobCreate` | Used |
| `PUT /api/jobs/{job_id}` | `jobs.edit_job`; owner-filtered update | Recruiter; `JobUpdate` | Used |
| `PATCH /api/jobs/{job_id}/status` | `jobs.update_job_status`; owner update | Recruiter; `JobStatusUpdate` | Used |
| `DELETE /api/jobs/{job_id}` | `jobs.delete_job`; hard delete owned job | Recruiter | Used; orphan risk |
| `POST /api/saved-jobs` | `data.save_job`; legacy upsert | Job seeker | No active caller |
| `GET /api/saved-jobs` | `data.saved_jobs`; legacy raw Mongo documents | Job seeker | No active caller |
| `DELETE /api/saved-jobs/{job_id}` | `data.unsave_job`; legacy delete | Job seeker | No active caller |
| `POST /api/saved-jobs/import` | `data.import_saved_jobs`; legacy bulk upsert | Job seeker; list of dictionaries | No active caller |
| `POST /api/applications` | `data.apply`; inserts internal application | Job seeker; query params and ownership checks | Used |
| `GET /api/applications` | `data.applications`; own applications + job lookup | Job seeker | Used |
| `PUT /api/applications/{application_id}` | `data.update_application`; own status/history update | Job seeker; only `withdrawn` accepted | Used |
| `GET /api/notifications` | `data.notifications`; current user list | Active job-seeker/recruiter/admin | Legacy; role-specific APIs used |
| `PUT /api/resumes` | `resumes.save_resume`; update legacy profile resume | Job seeker; extracted text nonempty | No active caller |
| `GET /api/resumes` | `resumes.get_resume`; legacy profile resume lookup | Job seeker | No active caller |
| `GET /api/career-profiles` | `career.list_profiles` | Job seeker; archive/limit query validation | Used |
| `POST /api/career-profiles` | `career.create_profile`; insert | Job seeker; `CareerProfileCreate` | Used |
| `GET /api/career-profiles/{profile_id}` | `career.get_profile`; owner lookup | Job seeker + owner filter | Used |
| `PUT /api/career-profiles/{profile_id}` | `career.update_profile`; owner update | Job seeker; `CareerProfileUpdate` | Used |
| `DELETE /api/career-profiles/{profile_id}` | `career.archive_profile`; soft archive | Job seeker + owner filter | Used |
| `POST /api/career-profiles/{profile_id}/resume-versions` | `career.create_resume_version`; insert extracted text | Job seeker + owner; `ResumeVersionCreate` | Used |
| `GET /api/career-profiles/{profile_id}/resume-versions` | `career.list_resume_versions`; list | Job seeker + owner | Used |
| `POST /api/career-profiles/{profile_id}/resume-versions/{version_id}/activate` | Activate version | Job seeker + profile/version owner | Used |
| `DELETE /api/career-profiles/{profile_id}/resume-versions/{version_id}` | Delete inactive version | Job seeker + owner; active version conflicts | Used |
| `POST /api/career-profiles/{profile_id}/analyses` | `career.create_analysis`; insert | Job seeker + profile/resume ownership; score 0–100 | Used |
| `GET /api/career-profiles/{profile_id}/analyses` | List newest analyses | Job seeker + owner; limit 1–100 | Used |
| `DELETE /api/career-profiles/{profile_id}/analyses/{analysis_id}` | Delete analysis | Job seeker + owner | Used |
| `POST /api/career-profiles/{profile_id}/saved-jobs` | Insert profile saved-job snapshot | Job seeker + owner; source/status schema | Used |
| `GET /api/career-profiles/{profile_id}/saved-jobs` | List saved jobs | Job seeker + owner | Used |
| `DELETE /api/career-profiles/{profile_id}/saved-jobs/{job_id}` | Delete saved record | Job seeker + owner | Used |
| `PATCH /api/career-profiles/{profile_id}/saved-jobs/{job_id}/status` | Update status | Job seeker + owner; literal status enum | Used |
| `POST /api/career-profiles/{profile_id}/external-applications` | Record external application snapshot/URL | Job seeker + owner; URL schema | Used |
| `POST /api/career-profiles/{profile_id}/gap-analysis` | Compute and persist gap result | Job seeker + owner; `GapAnalysisCreate` | Used |
| `POST /api/career-profiles/{profile_id}/roadmaps` | Generate/persist roadmap milestones | Job seeker + owner; `RoadmapCreate` | Used |
| `GET /api/career-profiles/{profile_id}/roadmaps` | List roadmaps | Job seeker + owner | Used |
| `PATCH /api/career-profiles/{profile_id}/roadmaps/{roadmap_id}/milestones/{milestone_id}` | Update milestone/completion | Job seeker + owner; `MilestoneUpdate` | Used |
| `POST /api/career-profiles/{profile_id}/resume-comparison` | Compare two owned resume versions; persist | Job seeker + owner; two version IDs/job text | Used |
| `POST /api/career-profiles/{profile_id}/job-intelligence` | Parse/persist job description | Job seeker + owner; job text | Used |
| `GET /api/career-profiles/{profile_id}/application-analytics` | Aggregate owned applications | Job seeker + owner | Used |
| `POST /api/career-profiles/{profile_id}/interviews` | Generate/persist interview questions | Job seeker + owner; job text | Used, but broken by M-17 |
| `GET /api/career-profiles/{profile_id}/interviews/{session_id}` | Get owned interview | Job seeker + owner | Used |
| `POST /api/career-profiles/{profile_id}/interviews/{session_id}/answers` | Update answer/feedback | Job seeker + session owner; answer schema | Used; session creation blocker |
| `GET /api/recruiter/overview` | `v7.recruiter_overview`; recruiter jobs/apps aggregate | Recruiter | Used |
| `GET /api/recruiter/applicants` | Applicants + profiles + resumes | Recruiter; recruiter-owned query | Used; duplicate resume lookup |
| `GET /api/recruiter/applications/{application_id}` | Application detail/history | Recruiter + owner filter | Used |
| `PUT /api/recruiter/applications/{application_id}` | Review status/notes + history | Recruiter; `RecruiterApplicationUpdate` | Used |
| `GET /api/recruiter/interviews` | List interviews | Recruiter | Used |
| `POST /api/recruiter/interviews` | Schedule interview | Recruiter; owned application + future datetime | Used |
| `PATCH /api/recruiter/interviews/{interview_id}` | Update interview | Recruiter + owner; schema | Used |
| `GET /api/recruiter/company` | Company profile | Recruiter | Used |
| `PUT /api/recruiter/company` | Update company profile | Recruiter; `RecruiterCompanyUpdate` | Used |
| `GET /api/recruiter/analytics` | Recruiter application/job aggregates | Recruiter | Used |
| `GET /api/recruiter/notifications` | Recruiter notifications | Recruiter | Used |
| `POST /api/recruiter/notifications/read` | Mark own notifications read | Recruiter | Used |
| `GET /api/candidate/overview` | Candidate metrics/recent applications | Job seeker | Used; M-20 |
| `GET /api/candidate/notifications` | Candidate notifications | Job seeker | Used |
| `POST /api/candidate/notifications/read` | Mark own notifications read | Job seeker | Used |
| `GET /api/recruiters/me` | Legacy recruiter profile | Recruiter | Legacy client call |
| `PUT /api/recruiters/me` | Legacy company update via query parameters | Recruiter | Older UI/API; not V7 company editor |
| `GET /api/recruiters/me/jobs` | Legacy recruiter jobs/app counts | Recruiter | Older client method |
| `GET /api/recruiters/me/applications` | Legacy recruiter applications | Recruiter | Older client method |
| `PUT /api/recruiters/me/applications/{application_id}` | Legacy status/notes query update | Recruiter; enumerated status | Legacy client method |
| `GET /api/admin/overview` | Platform metrics/recent records/health | Admin | Used |
| `GET /api/admin/dashboard` | Legacy counts | Admin | Used by older admin view |
| `GET /api/admin/users` | Paginated/search/filter user list | Admin; query bounds | Used |
| `GET /api/admin/users/{user_id}` | User details | Admin | Used |
| `POST /api/admin/users/{user_id}/status` | Suspend/reactivate | Admin; status validation | Used |
| `DELETE /api/admin/users/{user_id}` | Delete/disable user operation | Admin | Used |
| `GET /api/admin/recruiters` | Recruiter list | Admin; filters/pagination | Used |
| `GET /api/admin/recruiters/{recruiter_id}` | Recruiter details | Admin | Used |
| `GET /api/admin/jobs` | Paginated/filterable jobs | Admin | Used |
| `GET /api/admin/jobs/{job_id}` | Job details | Admin | Used |
| `POST /api/admin/jobs/{job_id}/moderate` | Moderate job status | Admin; status validation | Used |
| `DELETE /api/admin/jobs/{job_id}` | Admin job deletion | Admin | Used |
| `GET /api/admin/applications` | Applications list | Admin; pagination | Used |
| `GET /api/admin/analytics` | Platform aggregates; scans full users/jobs/applications collections | Admin | Used; unbounded aggregation noted in M-22 |
| `GET /api/admin/audit-logs` | Audit history | Admin; pagination | Used |
| `GET /api/admin/settings` | Platform settings | Admin | Used |
| `PUT /api/admin/settings` | Update platform settings | Admin; `AdminSettingsUpdate` | Used |

**Parallel Node/Vercel interfaces:** `POST /api/jobs` in `api/jobs.js` expects `{keywords, location}` in the request body. The frontend calls `POST /api/jobs/search?keywords=...&location=...` with no body. Vite’s `/api/jobs` middleware also parses a body. These are not contract-equivalent to the FastAPI route or the frontend. No matching endpoint was found for the extra path in a Vercel route definition.

## 18. Static, hardcoded, fake, mock and placeholder functionality

- Browser model/vocabulary are static exported assets; inference is real, not a canned score.
- `career.js` has a fixed skill lexicon; `ranking.js` is deterministic.
- Roadmap milestones and interview questions/feedback are generated templates/rules, persisted but not generative AI.
- Public preview samples and project/team facts are static demonstration content.
- No confirmed random score generation.
- Some stats are real database aggregates; the candidate profile-completion and recent-application presentation are defective (M-20).
- Legacy local dashboard reflects browser records, not the active account dashboard.

## 19. Missing/empty endpoints, broken controls and links

- Missing: refresh-token rotation, email verification, password reset, account deletion, and a live-verified deployment recipe.
- Interview creation endpoint fails (M-17).
- The public home’s “Explore RoleSync”/section anchors from the historical duplicate `HomePage.jsx` are not active route controls; no active matching anchor navigation was found.
- Legacy `/api/resumes`, `/api/saved-jobs`, and `/api/notifications` remain implemented but are disconnected from current profile-scoped flows.
- Recruiter and candidate V7 controls make matching API calls in code; no full interaction/browser run was possible.
- `main.jsx` writes local history with an empty `catch`, so a storage quota/security error can be hidden (M-05).

## 20. Security and authorization issues

No confirmed auth bypass or cross-user data exposure was reproduced. Backend checks are present in source. Important residual risks: process-local rate limiting; no refresh/revocation mechanism; no email-verification enforcement; no two-account ownership tests; optional `COOKIE_SECURE=false` example must not be used in production; browser-global legacy data can be imported into an arbitrary selected account; and resume extracted text is server-persisted despite broad local-only copy. CORS is restricted to configured `FRONTEND_ORIGIN` in code, but deployed settings are unverified.

## 21. Industry-standard violations

1. Misleading privacy statement does not disclose account resume text persistence.
2. A fit percentage is persisted from a binary-model confidence score, not a calibrated compatibility measure.
3. Candidate dashboard reports a completion percentage from a legacy profile record and shows opaque job IDs.
4. Recruiter/candidate overview routes read unbounded collections into process memory.
5. Hard deletion of jobs can leave applications/saved snapshots referring to missing job records.
6. User/profile records can be partially created if registration inserts succeed before a later profile insert fails.
7. Browser legacy records have no owner and migration cannot establish provenance.
8. Deployment entry points are duplicated and incompatible; production SPA refresh/API routing was not verified.

## 22. Error handling, validation, accessibility and performance

**Positive:** Pydantic limits many input sizes/ranges; API client has timeout and structured errors; auth has error messages; Jooble paths handle upstream failures; role pages have loading/error/empty states; PDFs are size-limited; reduced-motion handling exists in landing components; route controls use buttons and labels in many forms.

**Gaps:** `main.jsx:store` suppresses localStorage write failure. Legacy profile PUT applies default empty lists to omitted fields. Registration has multiple non-transactional inserts. Recruiter V7 overview loads all jobs/applications, and candidate overview loads all applications/roadmaps. Candidate recent applications have no sort and show IDs. Accessibility contrast, keyboard traversal, mobile behavior and visual regressions were not verified in a browser. Build emits CSS import-order and Lucide `"use client"` warnings. Production JS bundle is about 433 KB (121 KB gzip); PDF worker is about 1.376 MB.

## 23. Testing and verification results

| Check | Result |
|---|---|
| `npm test` | PASS, 22 tests |
| `.venv\Scripts\python.exe -m pytest backend/tests -q` | PASS, 24 tests |
| `.venv\Scripts\python.exe -m compileall backend` | PASS |
| `npm run build` | PASS; warnings noted above |
| `npm audit --omit=dev --audit-level=moderate` | PASS; zero reported production dependency vulnerabilities |
| Three direct model cases + three ranking results | PASS; output in section 11 |
| Python AST route inventory | 86 FastAPI route decorators across routers |
| Browser interaction | UNVERIFIED; local browser could not connect to Vite |
| Direct HTTP to FastAPI/localhost | UNVERIFIED; loopback requests could not connect |
| Two-account data isolation | UNVERIFIED; requires reachable test DB and two disposable accounts |
| Wrong role / another user token | UNVERIFIED at runtime; source ownership/role guards inspected |
| MongoDB behavior/index state | UNVERIFIED; requires reachable testing DB |
| Jooble live search | UNVERIFIED; requires reachable upstream and valid credentials |
| SPA deep-link refresh/deployed cookies | UNVERIFIED; deployment host/config unavailable |

The attempt to exercise `/api/users/me` through a local FastAPI test client did not return within the bounded wait and was stopped; no response code is claimed from that attempt. Missing/invalid/expired-token runtime outcomes therefore remain unverified in this audit.

## 24. Issue tracker vs previous audit

| Old ID | Title | Verdict | Current evidence |
|---|---|---|---|
| C-01 | Account state and local career data not isolated | PARTIALLY FIXED | Profile-scoped APIs and ownership now exist, but `cmHistory` and `cmSavedJobs` remain browser-global and import has no provenance (`main.jsx`, `platform.jsx`) |
| C-02 | UI claims Mongo persistence that did not exist | FIXED | Active FAQ now describes Mongo-backed saved/status data; profile-scoped API writes exist (`pages.jsx`, `career.py`). Resume privacy is a separate new issue M-18 |
| C-03 | Frontend deployment and backend API routes not coherent | STILL OPEN | FastAPI origin must be separately deployed; Vite/Vercel Jooble handlers mismatch frontend `/api/jobs/search` contract (`api.js`, `vite.config.js`, `api/jobs.js`) |
| M-01 | Resume save/get endpoints disconnected | PARTIALLY FIXED | New profile-scoped resume-version flow is wired; legacy `/api/resumes` remains unused (`platform.jsx`, `career.py`, `resumes.py`) |
| M-02 | Backend saved-job endpoints disconnected | FIXED | Active profile-scoped list/save/status/delete calls are used; legacy `/api/saved-jobs` remains unused (`api.js`, `main.jsx`, `career.py`) |
| M-03 | External Jooble jobs cannot be recorded as applications | FIXED in code | External application endpoint and UI callback exist (`career.py`, `main.jsx`) |
| M-04 | No server-side analysis history | FIXED in code | Profile analysis create/list/delete API and UI integration exist (`career.py`, `platform.jsx`) |
| M-05 | Local storage failures hidden | STILL OPEN | Local history write still has empty `catch` (`main.jsx:store`) |
| M-06 | `source=jooble` discovery never returns persisted jobs | STILL OPEN / low relevance | `jobs.discover` queries Mongo; Jooble search results are not persisted. No active caller needs the filter |
| M-07 | Registration is not transactional | STILL OPEN | User/profile inserts are separate writes in `auth.register` |
| M-08 | Profile uniqueness not enforced | STILL OPEN | No unique userId index for legacy job-seeker/recruiter profiles |
| M-09 | Job deletion leaves orphan references | STILL OPEN | Recruiter delete removes only job document (`jobs.delete_job`) |
| M-10 | Omitted profile fields may reset | PARTIALLY FIXED | New career profile update uses `exclude_unset`; legacy profile update uses defaults with `exclude_none` and can reset lists (`profiles.update_profile`) |
| M-11 | Recruiter review UI missing | FIXED in code | V7 applicant/status controls call recruiter review API |
| M-12 | Job-seeker status UI missing | FIXED in code | Candidate application controls call own-application update endpoint |
| M-13 | Local status vocabulary mismatch | PARTIALLY FIXED | Current account paths use profile records; legacy local dashboard still omits `Planning to Apply` (`pages.jsx`, `saved-jobs.js`) |
| M-14 | Admin seed can falsely report success | FIXED | `repair_admin_updates` rejects non-admin existing account and verifies saved admin |
| M-15 | Malformed signed token can cause 500 | FIXED in code | `current_user` checks `payload.get("sub")` and returns 401 when missing |
| M-16 | Auth rate limit is process-local | STILL OPEN | `rate_limit.py` uses in-memory `defaultdict(deque)` |
| L-01 | API response shapes inconsistent | STILL OPEN | Several endpoints return raw Mongo docs; others normalize |
| L-02 | API client omits backend endpoints | PARTIALLY FIXED | Most V4/V7 endpoints now have client methods; legacy endpoints still omitted/disconnected |
| L-03 | Login password min differs | STILL OPEN | UI requires 8 characters; backend `LoginRequest` accepts 1–128 |
| L-04 | `emailVerified` unused | STILL OPEN | Registration sets false; login/current-user do not enforce it |
| L-05 | Admin moderation controls absent | FIXED in code | Admin UI exposes status/moderation actions and calls admin endpoints |

## 25. Current issues grouped by severity

### High

#### M-17 — Interview session creation crashes
- **Status vs last audit:** New.
- **Feature/module:** Interview preparation.
- **Exact location:** `backend/routers/intelligence.py`, `create_interview`; authenticated user object from `backend/dependencies.py:current_user`.
- **Current behavior:** Inserts `user["__id"]`; user documents have `_id`, so session creation raises `KeyError` before Mongo insert.
- **Expected:** Store `user["_id"]` and return a created session.
- **Impact:** Core interview-preparation workflow cannot begin.
- **Severity / verification:** High / VERIFIED-CODE.
- **Recommended fix:** Use the canonical user `_id`; add a focused route test that asserts record owner and session retrieval.

#### M-18 — Broad local-only résumé privacy claim is misleading
- **Status vs last audit:** New.
- **Feature/module:** Public privacy copy and resume storage.
- **Exact location:** `pages.jsx` `FAQ`/privacy note; `platform.jsx` resume upload; `backend/routers/career.py:create_resume_version`.
- **Current behavior:** Extracted text is sent in JSON and stored in Mongo, while active copy says résumé content stays on device.
- **Expected:** Scope the claim to local analyzer inference and explicitly disclose the account resume-save/upload behavior.
- **Impact:** Users may make a privacy decision based on an inaccurate statement.
- **Severity / verification:** High / VERIFIED-CODE.
- **Recommended fix:** Amend active privacy copy and upload consent; verify network payload and retention/deletion wording.

#### M-19 — Model confidence is stored as compatibility score
- **Status vs last audit:** New.
- **Feature/module:** Analyzer result/history.
- **Exact location:** `main.jsx` analysis completion; `career.py:create_analysis`.
- **Current behavior:** `item.confidence` is submitted as `compatibility_score`. The model’s `confidence` is confidence in a binary strong/weak class; weak output can carry 96.9.
- **Expected:** Persist/display class confidence separately from a fit score, or calculate a calibrated fit value with documentation.
- **Impact:** High number can be interpreted as a high fit when the model actually predicts weak.
- **Severity / verification:** High / VERIFIED-RUN + VERIFIED-CODE.
- **Recommended fix:** Separate `class_confidence` and compatibility score fields; add a regression case for a confident weak prediction.

### Medium

#### C-01 — Legacy local records remain browser-global
- **Status vs last audit:** Partially fixed.
- **Feature/module:** Analysis/saved-job migration and account isolation.
- **Exact location:** `main.jsx` local keys; `platform.jsx:importLegacyData`.
- **Current behavior:** New account data is profile-scoped, but old `cmHistory`/`cmSavedJobs` have no user identifier and can be imported into a currently selected profile.
- **Expected:** Keep legacy data clearly local-only or require user confirmation plus a visible review/ownership step; do not imply it belongs to the current account.
- **Impact:** Shared-browser data may be misattributed to another account.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Show records for review before import, disclose source/local status, and namespace future browser data by account.

#### C-03 — Deployment contract remains split
- **Status vs last audit:** Still open.
- **Feature/module:** Production frontend/API deployment.
- **Exact location:** `api.js:searchJobs`, `vite.config.js`, `api/jobs.js`, `backend/main.py`.
- **Current behavior:** Frontend posts query parameters to `/api/jobs/search`; Node handlers expect JSON body at `/api/jobs`. Account routes require separate FastAPI deployment and configured base URL. No deployment rewrite/config was verified.
- **Expected:** One documented production topology with matching routes, cookies, CORS and SPA fallback.
- **Impact:** A static/Vercel-only deployment cannot provide the account API and may fail Jooble search.
- **Severity / verification:** Medium / VERIFIED-CODE; deployed behavior UNVERIFIABLE.
- **Recommended fix:** Select one API host/proxy, align method/path/body, configure SPA deep-link fallback, then verify deployed flows.

#### M-05 — Local history write errors are swallowed
- **Status vs last audit:** Still open.
- **Feature/module:** Local report cache.
- **Exact location:** `main.jsx:store`.
- **Current behavior:** `localStorage.setItem` exception is caught with an empty handler.
- **Expected:** Surface persistence failure and avoid success-shaped save state.
- **Impact:** A report may appear saved but disappear after reload.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Set visible storage error and distinguish server-persisted from browser-only reports.

#### M-07 — Registration writes are not atomic
- **Status vs last audit:** Still open.
- **Feature/module:** Registration.
- **Exact location:** `backend/routers/auth.py:register`.
- **Current behavior:** User and one or more profile documents are inserted sequentially; a later insert failure leaves partial account state.
- **Expected:** Atomic creation or compensating rollback.
- **Impact:** Orphan accounts can block retry or have missing required profile data.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Use a Mongo transaction where supported or delete the created user on profile-write failure; test injected failure.

#### M-08 — Legacy profile ownership uniqueness is not enforced
- **Status vs last audit:** Still open.
- **Feature/module:** Legacy job-seeker/recruiter profiles.
- **Exact location:** `backend/database.py:connect`.
- **Current behavior:** Indexes do not enforce one legacy profile per `userId`; new career profiles intentionally permit multiple.
- **Expected:** Unique index for one-to-one legacy profile collections.
- **Impact:** Concurrent or repeated creation can yield ambiguous profile reads.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Add unique indexes after checking/remediating duplicate legacy rows.

#### M-09 — Hard-deleting jobs leaves references
- **Status vs last audit:** Still open.
- **Feature/module:** Recruiter job deletion.
- **Exact location:** `backend/routers/jobs.py:delete_job`.
- **Current behavior:** Deletes the owned job only; application references and saved snapshots remain.
- **Expected:** Preserve immutable job snapshots or use soft-delete/cascade policy.
- **Impact:** Applications may lose job title/detail context; records become orphaned.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Adopt soft deletion or persist job snapshots in applications and test deleted-job history.

#### M-10 — Legacy profile PUT can reset omitted fields
- **Status vs last audit:** Partially fixed.
- **Feature/module:** User profile API.
- **Exact location:** `backend/schemas.py:ProfileUpdate`, `backend/routers/profiles.py:update_profile`.
- **Current behavior:** Default empty lists are included by `.dict(exclude_none=True)`, so partial updates can overwrite existing lists.
- **Expected:** Preserve omitted values.
- **Impact:** Clients using the legacy endpoint can erase skills/education/experience/projects.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Use `exclude_unset=True` or PATCH semantics; add partial-update regression test.

#### M-16 — Auth throttling is per process
- **Status vs last audit:** Still open.
- **Feature/module:** Login/register rate limiting.
- **Exact location:** `backend/rate_limit.py:auth_rate_limit`.
- **Current behavior:** Limits are in an in-memory dictionary keyed by client IP.
- **Expected:** Shared limit storage in multi-worker/replica deployment.
- **Impact:** Attackers can distribute attempts across processes/instances; process restart resets limits.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Use shared store (for example Redis) and test across workers.

#### M-20 — Candidate overview uses stale profile collection and opaque job IDs
- **Status vs last audit:** New.
- **Feature/module:** Candidate dashboard.
- **Exact location:** `backend/routers/v7.py:candidate_overview`; `role-workspaces.jsx:CandidateDashboard`; `career.py` profile CRUD.
- **Current behavior:** Completion reads legacy `job_seeker_profiles`; active profile editing writes `career_profiles`. Recent applications are unsorted and the UI prints `jobId`.
- **Expected:** Derive completion from active career profile and return sorted applications with title/company.
- **Impact:** Completion can remain 0 despite a complete profile; activity is not human-readable.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Use selected/active career profile fields and join job title/company; sort by `appliedAt`; add route/component test.

#### M-22 — Role overview aggregation is unbounded
- **Status vs last audit:** New.
- **Feature/module:** Recruiter/candidate dashboards.
- **Exact location:** `backend/routers/v7.py:recruiter_overview`, `candidate_overview`, `recruiter_analytics`; `backend/routers/admin.py:analytics`.
- **Current behavior:** Reads all recruiter jobs/applications and candidate applications/roadmaps into memory for counts and sorting; admin analytics also iterates complete user/job/application collections.
- **Expected:** Database aggregation/count queries and paginated recent lists.
- **Impact:** Memory/response time grows linearly with platform history.
- **Severity / verification:** Medium / VERIFIED-CODE.
- **Recommended fix:** Use Mongo aggregation/counts and bounded recent queries; verify with seeded large records.

#### M-23 — Profile-scoped indexes are dropped/recreated at every startup
- **Status vs last audit:** New.
- **Feature/module:** MongoDB startup/index lifecycle.
- **Exact location:** `backend/database.py:ensure_profile_scoped_index`.
- **Current behavior:** Drops the new named index whenever present, then recreates it during every `connect()`.
- **Expected:** Create/migrate only when index definition differs.
- **Impact:** Unnecessary index rebuilds and startup cost; duplicates can make recreation fail.
- **Severity / verification:** Medium / VERIFIED-CODE; live DB impact UNVERIFIABLE.
- **Recommended fix:** Compare existing definition and no-op when current; implement explicit migration for old indexes.

### Low

#### M-06 — Jooble source filter does not return live Jooble listings
- **Status vs last audit:** Still open; low relevance.
- **Feature/module:** Job discovery endpoint.
- **Exact location:** `backend/routers/jobs.py:discover` and `search_jobs`.
- **Current behavior:** `source=jooble` queries Mongo, but Jooble search responses are not persisted.
- **Expected:** Either define this filter as persisted-only or route it to Jooble search.
- **Impact:** Direct callers receive an empty list for the Jooble source.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Remove/rename unsupported source filter or implement explicit external search behavior.

#### L-01 — Response schemas are inconsistent
- **Status vs last audit:** Still open.
- **Feature/module:** API contracts.
- **Exact location:** `backend/routers/data.py`, `profiles.py`, `career.py`, `admin.py`.
- **Current behavior:** Some handlers return raw Mongo records; others normalize IDs and fields.
- **Expected:** Stable response models without internal fields.
- **Impact:** Client behavior depends on endpoint-specific serialization.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Add response models and contract tests per public route.

#### L-02 — Legacy API surface remains disconnected
- **Status vs last audit:** Partially fixed.
- **Feature/module:** Frontend API client.
- **Exact location:** `api.js`; legacy `/api/resumes`, `/api/saved-jobs`, `/api/notifications`.
- **Current behavior:** Most new V4/V7 endpoints are connected, but legacy routes remain without active client calls.
- **Expected:** Clearly deprecate unused routes or expose them intentionally.
- **Impact:** Duplicated contracts increase maintenance and can confuse future UI work.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Document and remove/deprecate redundant endpoints in a separately scoped change.

#### L-03 — Login password minimum differs by layer
- **Status vs last audit:** Still open.
- **Feature/module:** Login form validation.
- **Exact location:** `platform.jsx:AuthForm`, `backend/schemas.py:LoginRequest`.
- **Current behavior:** UI min length 8; server accepts 1–128.
- **Expected:** Consistent login validation (registration policy may remain stricter).
- **Impact:** Existing short-password accounts cannot log in through current form.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Align login UI with existing account policy; retain registration minimum.

#### L-04 — Email verification flag is not enforced
- **Status vs last audit:** Still open.
- **Feature/module:** Registration/auth.
- **Exact location:** `backend/routers/auth.py`, `backend/dependencies.py`.
- **Current behavior:** New accounts have `emailVerified: false`, but login/current-user allow them.
- **Expected:** Implement verification or remove the implied state.
- **Impact:** The field suggests a security/verification control that is absent.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Add complete verification lifecycle or remove the unused flag/copy.

#### L-09 — Saved recruiter job is labeled as Jooble
- **Status vs last audit:** New.
- **Feature/module:** Saved-job provenance.
- **Exact location:** `main.jsx:saveJob`.
- **Current behavior:** Every saved job API payload sets `source: "jooble"` even when the result came from RoleSync recruiter listings.
- **Expected:** Derive source from the job record.
- **Impact:** Saved-job source analytics/labels are incorrect, although snapshot remains available.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Map the source based on normalized job source and test both listing types.

#### L-06 — Duplicate resume lookup in recruiter applicants route
- **Status vs last audit:** New.
- **Feature/module:** Recruiter applicant listing performance.
- **Exact location:** `backend/routers/v7.py:recruiter_applicants`.
- **Current behavior:** Identical `resume_versions.find_one` executes twice for each applicant with a resume version.
- **Expected:** One lookup.
- **Impact:** Redundant database round trip per matching applicant.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Remove the duplicate query and add a query-count-focused unit test if practical.

#### L-07 — Unused duplicate landing page has stale claims
- **Status vs last audit:** New.
- **Feature/module:** Frontend maintenance.
- **Exact location:** `HomePage.jsx`.
- **Current behavior:** Not imported by the active `main.jsx`/`public-site.jsx` path; has separate marketing claims and duplicate sections.
- **Expected:** Keep one canonical home page or label the file as intentionally unused.
- **Impact:** Future edits may update the wrong page or reintroduce inaccurate claims.
- **Severity / verification:** Low / VERIFIED-CODE.
- **Recommended fix:** Remove/deprecate only after confirming no external embedding depends on it.

#### L-08 — Duplicate Jooble adapters have incompatible contracts
- **Status vs last audit:** New.
- **Feature/module:** Job search integration.
- **Exact location:** `backend/routers/jobs.py`, `vite.config.js`, `api/jobs.js`, `server/jooble.js`.
- **Current behavior:** Three handlers differ in URL, method/body/query expectations and normalization.
- **Expected:** One shared public contract and one documented deployment path.
- **Impact:** Local/deployed job search can behave differently.
- **Severity / verification:** Low / VERIFIED-CODE; deployment behavior UNVERIFIABLE.
- **Recommended fix:** Consolidate or make adapters conform to the same contract with contract tests.

## 26. What works correctly

- Public route table allows `/` without authentication and sends login/register to the right role dashboard in code.
- The frontend and backend have separate role guards; current-user lookup reloads the DB role/status rather than trusting token role alone.
- Passwords are bcrypt-hashed; admin output excludes password hashes.
- Candidate resume versions, analyses and saved jobs are profile/user-scoped in current endpoints.
- Internal applications validate job publication and user-owned profile/resume references.
- Recruiter job writes and application review include recruiter ownership filters.
- Admin actions are role-protected and audit-related routes exist.
- Browser PDF/TXT extraction, Web Worker model loading, skill matching, and weighted job ranking are implemented.
- Jooble key is server-side; source links are preserved for external records.
- Admin seed now validates/rejects an existing non-admin account rather than falsely claiming success.
- Build and existing JS/Python tests pass.

## 27. Recommended fix order

1. **Fix M-17 and M-19:** correct interview owner key; stop treating class confidence as compatibility. Add focused regression tests.
2. **Fix M-18:** correct privacy copy and obtain explicit consent before server-side resume text storage.
3. **Fix M-20:** use the canonical career profile and join readable application details.
4. **Resolve C-03/L-08:** choose a single API deployment contract; verify login, cookie, search, SPA refresh and role routing against an actual deployment.
5. **Fix M-05/C-01:** make local persistence failures visible and make legacy migration reviewable/user-aware.
6. **Fix M-23/M-07/M-08/M-09:** safer index migration, atomic registration, one-to-one profile constraints, and job-history retention.
7. **Fix M-16/M-22:** use shared auth throttling and bounded/aggregated dashboard queries.
8. **Close L-01–L-04 and M-06/L-02:** stabilize/deprecate API contracts, align login validation, and resolve unused legacy paths.
9. **Run integration verification:** two disposable users, all three roles, ownership attacks, live Jooble, resume upload/delete, application status history, mobile/keyboard flows.

## 28. Missing features

- Refresh-token rotation/revocation.
- Email verification and password reset.
- Verified production deployment and SPA rewrite configuration.
- Explicit privacy/retention controls for saved resume text.
- Correctly calibrated/documented fit score distinct from model class confidence.
- Working interview-session creation.
- Paginated/aggregated dashboard APIs at scale.
- Consistent response models and deprecation plan for legacy routes.
- Integration/browser tests covering profile ownership, role access, application flow, and account switching.

## 29. Final system assessment

RoleSync is more than a static UI or mock: it has a real local model, a deterministic discovery ranker, substantial account-owned Mongo schemas/routes, and separate candidate/recruiter/admin interfaces. It is not yet a complete verified production job portal. Three high-severity issues directly affect user trust or feature correctness; live infrastructure and cross-user security tests remain outstanding; deployment contracts and legacy routes are duplicated; and some candidate dashboard metrics are inaccurate. Completion requires fixing the high issues, establishing one deployment topology, and passing end-to-end tests with isolated test accounts and a reachable non-production database.

## 30. Appendices

### Appendix A — Command/request log

| Command/request | Result |
|---|---|
| `npm test` | 22 tests passed |
| `.venv\Scripts\python.exe -m pytest backend/tests -q` | 24 tests passed |
| `.venv\Scripts\python.exe -m compileall backend` | Passed |
| `npm run build` | Passed; CSS import and ignored Lucide directive warnings |
| `npm audit --omit=dev --audit-level=moderate` | No production vulnerabilities reported |
| Node script loading `public/encoder.bin` and `public/vocab.json`, three model pairs + `rankJobs` cases | Completed; numeric outputs recorded in section 11 |
| AST/decorator route inventory over `backend/routers/*.py` | 86 routes found |
| `git status --short`, root/docs listing | Existing untracked input `docs/REAUDIT_PROMPT.md`; no project source edits made for this audit |
| Local requests to `localhost:8000`, browser attempt to Vite at `127.0.0.1:5173` | Could not connect; live API/browser flows not verified |
| FastAPI `TestClient` attempt at `/api/users/me` without/invalid/expired cookie | Did not return in bounded wait; stopped, no status code claimed |

### Appendix B — Files inspected

`FLOW.md`; `docs/REAUDIT_PROMPT.md`; `docs/v7.md`; `main.jsx`; `pages.jsx`; `HomePage.jsx`; `public-site.jsx`; `authenticated-shell.jsx`; `route-guard.js`; `platform.jsx`; `role-workspaces.jsx`; `admin.jsx`; `intelligence.jsx`; `discover.jsx`; `api.js`; `career.js`; `ranking.js`; `model.js`; `worker.js`; `resume.js`; `saved-jobs.js`; `auth-lifecycle.js`; `backend/main.py`; `backend/config.py`; `backend/database.py`; `backend/dependencies.py`; `backend/security.py`; `backend/rate_limit.py`; `backend/schemas.py`; `backend/seed_admin.py`; `backend/routers/auth.py`; `profiles.py`; `jobs.py`; `data.py`; `resumes.py`; `career.py`; `intelligence.py`; `v7.py`; `recruiters.py`; `admin.py`; `vite.config.js`; `api/jobs.js`; `server/jooble.js`; `package.json`; `.gitignore`; `.env.example`; project and docs folder listings.

### Appendix C — Not verified and required evidence

- **Two-account isolation / IDOR:** reachable isolated test MongoDB plus two disposable users and role tokens.
- **Live API and database persistence/index migration:** working network access to the configured testing database; do not use production.
- **Jooble search and original URLs:** valid non-production provider credential and upstream connectivity.
- **Browser public/authenticated flows, screen sizes, focus/contrast, route refresh:** reachable Vite/browser session and a running test backend.
- **Production deployment/cookies/CORS:** exact hosting topology, environment values (kept secret), SPA rewrite behavior, and deployed API origin.
- **Test client endpoint statuses:** a functioning in-process ASGI test harness; the attempted request did not complete.
- **`HomePage.jsx` external consumers:** repository source shows no active import; external embedding outside this repository was not checked.

No secret values are included in this report.
