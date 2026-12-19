# The RoleSync
The RoleSync is a React/Vite career intelligence application with a FastAPI/MongoDB account platform. It includes the existing local résumé/job-description analyzer, secure Jooble discovery, account-owned career profiles, resume version history, analysis history, saved jobs, and application tracking.

## RoleSync V4 — Career Intelligence

V4 adds deterministic career-intelligence tools around the existing BiLSTM
compatibility model:

- Career gap analysis with required/preferred requirements and recommendations.
- Personalized career roadmaps with persisted milestone progress.
- Resume version comparison against the same job description.
- Jooble-independent pasted job-description intelligence.
- Application analytics with external/platform separation.
- Deterministic interview preparation and answer feedback.

The existing BiLSTM model, weights, vocabulary, and inference algorithm are
unchanged. V4's gap, roadmap, resume-comparison, extraction, and interview
features use explicit deterministic logic and clearly label their methodology.
No external LLM provider is required.

Use Node.js 22.12+ with npm.

## Local setup

```text
npm ci
npm run dev
```

Open the URL printed by Vite. `npm run dev` includes a local `/api/jobs` middleware that uses the server-side `JOOBLE_API_KEY`.

Copy `.env.example` to `.env` and set:

```text
JOOBLE_API_KEY=your_jooble_api_key_here
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.em23vrg.mongodb.net/<database>?retryWrites=true&w=majority
MONGODB_DATABASE=rolesync-dashboard-testing
SESSION_SECRET=replace_with_a_long_random_secret
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_12_character_admin_password
VITE_API_BASE_URL=http://localhost:8000
FRONTEND_ORIGIN=http://localhost:5173
COOKIE_SECURE=false
```

Never put secrets in React components, frontend JavaScript, or `VITE_*` variables. Keep
`MONGODB_URI` and `SESSION_SECRET` server-side only.

Start the FastAPI backend with:

```text
python -m uvicorn backend.main:app --env-file .env --reload
```

The frontend requires authentication for Analyzer, Discover Jobs, and Dashboard.
After registration, RoleSync creates one initial career profile. Additional
profiles can be created from the job-seeker account workspace.

## Fresh MongoDB testing database

The local `.env` selects the separate database
`rolesync-dashboard-testing`. It uses the existing MongoDB connection string,
but `MONGODB_DATABASE` overrides the database name in the URI. The original
`careermatch` database is not modified by this configuration.

The backend initializes the collections used by the current architecture:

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

The V5.2 requested names map to existing collections:

- profiles → `career_profiles`
- resumes → `resume_versions`
- analysis_history → `analysis_results`
- roadmaps → `career_roadmaps`

Set `MONGODB_DATABASE=careermatch` only when intentionally using the legacy
database. Never copy legacy users into the testing database.

## V5.3 admin authentication

The shared `/dashboard` route is allowed for every authenticated role. Only
job-seeker feature routes require the `job_seeker` role. Administrators and
recruiters therefore reach their role dashboard instead of being redirected
to a repeated "Opening your dashboard…" state.

The admin dashboard uses the authenticated user already established by the
router and does not run a duplicate session check. Its metrics, users, jobs,
and applications requests load independently.

The controlled admin seeder repairs incomplete admin documents without
overwriting an existing password hash or valid account fields. It refuses to
convert a non-admin account with the configured admin email.

Create the first administrator only through the controlled seed script:

```text
python -m backend.seed_admin
```

## Jooble integration

The browser sends a request only to `/api/jobs`. The server-side service then calls the documented Jooble endpoint:

```text
POST https://pk.jooble.org/api/{JOOBLE_API_KEY}
Content-Type: application/json

{"keywords":"React developer","location":"Remote"}
```

The service:

- Keeps the key on the server.
- Applies a request timeout.
- Handles 429 rate-limit responses.
- Caches successful searches in memory.
- Normalizes Jooble results.
- Removes duplicate listings.
- Returns useful error codes to the UI.

## Account-owned career data

The FastAPI backend stores career profiles, resume versions, analysis reports,
saved jobs, and application records in MongoDB. Every profile and record is
checked against the authenticated account and profile owner.

The browser's legacy `cmHistory` and `cmSavedJobs` keys can be imported into a
selected career profile from the Account page. The import is explicit and
requires confirmation.

## V4 API

Career-intelligence endpoints are mounted under
`/api/career-profiles/{profile_id}`:

- `POST /gap-analysis`
- `POST /roadmaps`
- `GET /roadmaps`
- `PATCH /roadmaps/{roadmap_id}/milestones/{milestone_id}`
- `POST /resume-comparison`
- `POST /job-intelligence`
- `GET /application-analytics`
- `POST /interviews`
- `GET /interviews/{session_id}`
- `POST /interviews/{session_id}/answers`

## RoleSync V5 — Navigation and User Flow

V5 separates the public website from the authenticated application:

- Public routes: `/`, `/login`, `/register`.
- Protected routes: `/dashboard`, `/career-profiles`, `/analyzer`, `/discover`,
  `/job-intelligence`, `/roadmap`, `/resume-evolution`, `/applications`,
  `/interviews`, `/recruiter`, and `/admin`.
- Public navigation contains only Home and Login (or Dashboard for a
  signed-in visitor).
- Authenticated job seekers receive a desktop sidebar/mobile drawer with
  candidate features.
- Recruiters and administrators receive role-specific navigation.
- Successful login/registration redirects to `/dashboard`.
- Logout clears account state and redirects to `/`.
- Protected routes check the HTTP-only session and redirect unauthenticated
  users to `/login`.

The frontend uses browser History API routing without adding a router
dependency. Backend authorization remains the source of truth.

## RoleSync V6 — Platform Administrator Control Panel

V6 provides separate admin experiences:

- `/dashboard` is the real database-backed admin overview.
- `/admin` is the administration workspace.
- `/admin/users`, `/admin/recruiters`, `/admin/jobs`,
  `/admin/applications`, `/admin/analytics`, `/admin/audit-logs`, and
  `/admin/settings` are dedicated management pages.

The admin layout includes a collapsible desktop sidebar and responsive mobile
drawer. Administrative endpoints remain protected by backend `admin` role
checks.

User deletion is a safe soft deletion. Job deletion preserves application
history by changing the job status to `deleted`. Admin actions are recorded
in `admin_logs`.

## V5.1 authentication reliability

- Authentication uses explicit `loading`, `authenticated`, and
  `unauthenticated` states.
- Initial session verification runs once and is protected from stale
  completion.
- Login success updates authenticated state immediately; it does not wait for
  another session verification request.
- Login and session verification requests have bounded timeouts.
- HTTP errors preserve status codes for 401/timeout handling.
- Dashboard sections load independently so one failed endpoint does not block
  the dashboard layout.
- Public login/register pages do not perform a duplicate session check.

The current API documentation supplied with the project only documents `keywords` and `location`. The RoleSync does not invent unsupported Jooble parameters.

## Production build and tests

```text
npm test
npm run build
```

The build outputs static assets in `dist`. Vercel serves `api/jobs.js` as a serverless function.

## Vercel deployment

1. Import this project into Vercel.
2. Open Project Settings → Environment Variables.
3. Add `JOOBLE_API_KEY` with the Jooble key.
4. Configure it for Production, Preview, and Development.
5. Redeploy the project.

Do not paste the key into `vercel.json`, source files, or frontend environment variables. The key is required only on the server.

## Existing analyzer

The browser runs the pretrained Siamese BiLSTM locally with `model.js` and `worker.js`. `public/encoder.bin` and `public/vocab.json` are exports of the supplied RJDB inference weights. English inputs are truncated to 220 tokens per document. The separate keyword dictionary checks the full text.

The existing analyzer can still show reports locally, but authenticated
analysis completion is persisted to the selected career profile. PDF support
requires selectable text. Use print to save reports as PDF.

For educational use. Model confidence describes the predicted class only.

Model source: https://github.com/Rb927-rishi/Resume-Job-Description-Matching-using-Siamese-BiLSTM-Deep-Learning

Dataset: https://github.com/megagonlabs/rjdb

## Security note

The supplied `Api.txt` contained a real Jooble key. It has been migrated to `.env`, and `Api.txt` plus secret-bearing environment files are ignored by `.gitignore`. The key should be rotated through Jooble because the supplied file exposed it outside the server environment.

## Use your own model locally

The companion `export_model.py` uses Python with NumPy and PyTorch. Back up `public/encoder.bin` and `public/vocab.json` before changing them. Close the dev server, then run:

```text
python export_model.py "C:\path\to\RJDB-results\your-run"
npm run dev
```

Reload the page after conversion. Reports saved in your browser are not recomputed.
For educational use. Model confidence describes the predicted class only.
Model source https://github.com/Rb927-rishi/Resume-Job-Description-Matching-using-Siamese-BiLSTM-Deep-Learning
Dataset https://github.com/megagonlabs/rjdb

## Use your own model locally

The companion export_model.py in the downloadable source ZIP uses Python with NumPy and PyTorch in your notebook environment. Back up public/encoder.bin and public/vocab.json before changing them. Close the dev server, then run the following from the project folder with your own results directory containing best.pt and vocabulary.json.

    python export_model.py "C:\path\to\RJDB-results\your-run"
    npm run dev

Reload the page after conversion. This changes your local copy only. Reports saved in your browser are not recomputed, so keep track of the weights used when comparing results. The browser receives all deployed weights.
