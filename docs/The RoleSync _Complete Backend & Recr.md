# The RoleSync — Complete Backend & Recruiter Job Publishing Bug Fix

Act as a senior full-stack engineer specializing in React, FastAPI, MongoDB Atlas, Python, and production application security.

Project: **The RoleSync**  
Frontend: React + Vite  
Backend: FastAPI (Python)  
Database: MongoDB Atlas  
Authentication: Secure HTTP-only session cookies  
Environment: Windows 11, PowerShell

Your task is to investigate, fix, and verify the existing implementation. Do not rebuild the application or replace working functionality.

## 1. Critical MongoDB DuplicateKeyError

Current error when a recruiter publishes a job:

```text
pymongo.errors.DuplicateKeyError:
E11000 duplicate key error collection: careermatch.jobs
index: source_1_externalId_1
dup key: { source: "recruiter", externalId: null }
```

Root cause to investigate:

- The unique compound index on `source` and `externalId` is conflicting with recruiter-created jobs.
- Recruiter-created jobs have missing or null `externalId` values.
- The existing sparse unique index does not adequately handle explicitly stored null values.

Required fix:

1. Inspect `backend/database.py` and all job creation/import code.
2. Design the correct indexing strategy for external job records and recruiter-created jobs.
3. Replace the problematic index with an appropriate partial unique index, for example:

```python
await db.jobs.create_index(
    [("source", 1), ("externalId", 1)],
    unique=True,
    partialFilterExpression={
        "externalId": {"$type": "string"}
    },
    name="external_job_unique"
)
```

4. Check existing MongoDB indexes before creating or replacing anything.
5. Safely migrate/drop the old conflicting index by its exact name.
6. Do not drop collections, delete existing jobs, delete users, or reset the database.
7. Ensure recruiter-created jobs omit `externalId` entirely.
8. Ensure Jooble/external jobs retain stable external IDs and cannot be duplicated.
9. Ensure repeated database startup does not create conflicting indexes.

## 2. Fix Recruiter Job Publishing

Inspect:

- `backend/routers/jobs.py`
- Job creation schemas/models
- Recruiter authentication and authorization
- Frontend recruiter publishing form
- API client and error handling

The recruiter must be able to:

- Publish a job with title, company, location, description, required skills, employment type, experience level, salary (if supported), and application URL.
- Save the job persistently in MongoDB Atlas.
- See a clear success confirmation.
- See the newly created job immediately in their recruiter dashboard.
- Edit their own jobs.
- Delete or close their own jobs.
- View applicants for their own jobs.
- Never edit, delete, or manage another recruiter's jobs.

Validate all fields on the backend. Never trust frontend-provided recruiter IDs, ownership, source, or approval status.

## 3. Fix Frontend Form Reset Error

Current frontend error:

```text
Cannot read properties of null (reading 'reset')
```

Investigate the actual React form implementation.

Requirements:

- Do not call `.reset()` on a null DOM reference.
- Prefer controlled React form state where appropriate.
- If using a ref, safely check that it exists.
- Reset the form only after the backend confirms successful job creation.
- Preserve user-entered values when submission fails.
- Display useful API validation and server error messages.
- Prevent duplicate submissions while a request is pending.
- Show loading, success, and failure states.
- Do not show success when the database insert fails.
- Fix any incorrect event handling or null references.

## 4. Fix Unified Job Discovery

The RoleSync must support two job sources:

**External jobs**

- Retrieved from Jooble through the FastAPI backend.
- Preserve external source identity and external IDs.
- Do not expose the Jooble API key in frontend code.

**Recruiter jobs**

- Retrieved from MongoDB Atlas.
- Show only jobs approved/published according to the platform's moderation rules.
- Preserve recruiter/company identity.
- Display application information correctly.

Both sources should appear together in Discover Jobs without duplicate records or broken filters.

Do not let external jobs overwrite recruiter-created jobs.

## 5. Verify Role-Based Functionality

Test the complete workflow for all three roles.

### Job Seeker

- Register and log in.
- View and update personal profile.
- Upload/manage resume if supported.
- Discover external and recruiter-posted jobs.
- Save and unsave jobs.
- Apply for jobs.
- Track application statuses.
- View personal dashboard statistics.
- Ensure one user cannot access another user's private data.

### Recruiter

- Register and log in.
- Create/update company profile.
- Publish jobs.
- Edit and close their own jobs.
- View applicants.
- Update application statuses where authorized.
- View recruiter dashboard metrics.
- Ensure recruiters cannot access another recruiter's private information or applications.

### Admin

- Log in through the existing controlled admin account.
- View users, recruiters, jobs, applications, and platform metrics.
- Moderate recruiter jobs.
- Manage account status.
- View audit logs.
- Ensure admin-only endpoints are properly protected.
- Never expose public admin registration.

## 6. Fix MongoDB Initialization and Configuration

Inspect:

- `backend/database.py`
- `backend/config.py`
- `backend/main.py`
- `.env.example`

Requirements:

- Confirm MongoDB Atlas connection is established before database-dependent operations.
- Use the configured database name consistently.
- Ensure startup creates required indexes safely.
- Handle connection failures with useful server-side logging.
- Avoid silently pretending that database operations succeeded.
- Keep database credentials and session secrets server-side.
- Never print passwords, API keys, or full MongoDB connection strings.

Do not change the database name or connection settings without a clear reason.

## 7. Error Handling and API Reliability

Review all relevant FastAPI endpoints.

Requirements:

- Return appropriate HTTP status codes.
- Handle duplicate records gracefully.
- Handle validation errors clearly.
- Handle missing records with 404.
- Handle unauthorized access with 401/403.
- Prevent raw database exception traces from reaching frontend users.
- Log useful diagnostic details on the backend without exposing secrets.
- Ensure frontend API calls display meaningful errors instead of generic "Failed to fetch" messages.

## 8. Automated Testing

Add or update tests for:

**MongoDB/indexing**

- Recruiter jobs without external IDs can be inserted repeatedly.
- External jobs with distinct external IDs can coexist.
- Duplicate external IDs are rejected.
- Index initialization is repeatable.

**Recruiter functionality**

- Successful job publishing.
- Invalid job submission.
- Editing an owned job.
- Attempting to edit another recruiter's job.
- Closing/deleting an owned job.
- Applicant access restrictions.

**Frontend**

- Successful publishing resets the form.
- Failed publishing preserves form values.
- Null form references do not crash the UI.
- Loading state prevents duplicate submission.
- Error and success messages display correctly.

Use mocks or an isolated test database where appropriate. Never run destructive tests against production data.

## 9. Final Verification

Run the appropriate project checks:

```powershell
npm test
npm run build
.\.venv\Scripts\python.exe -m compileall -q .\backend
```

Also run the available Python backend tests and perform integration tests against a dedicated test database if configured.

Do not claim a test passed unless it was actually executed.

## 10. Important Development Rules

- First inspect the existing repository and understand its architecture.
- Preserve existing functionality and visual design.
- Do not replace FastAPI with Node.js or Express.
- Do not replace MongoDB Atlas with local storage.
- Do not introduce unnecessary frameworks or dependencies.
- Do not hardcode credentials.
- Do not delete existing user or job records.
- Do not rewrite unrelated components.
- Do not make mock data appear to be real database records

- Keep changes minimal, maintainable, and production-conscious.

## Expected Final Report

After implementing fixes, provide:

1. Root cause of each issue.
2. Files modified.
3. MongoDB index migration performed.
4. Recruiter publishing workflow verification.
5. Frontend form error verification.
6. Job seeker, recruiter, and admin functionality verification.
7. Tests executed and actual results.
8. Any remaining issues or manual configuration required.

**Definition of Done:** A recruiter can publish multiple jobs without duplicate-key errors, the records persist in MongoDB Atlas, the UI updates correctly, the form resets only after success, and existing authentication, job discovery, and role-based permissions continue working.
