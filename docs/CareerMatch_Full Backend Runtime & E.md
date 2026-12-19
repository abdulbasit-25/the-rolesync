# CareerMatch — Full Backend Runtime & End-to-End Verification

The React + FastAPI + MongoDB Atlas multi-role implementation is complete at the code level. Now perform a thorough runtime verification and fix any issues.

Do not redesign the application or introduce unnecessary features.

### 1. Environment Setup

- Inspect Python version and dependencies.
- Create an isolated virtual environment.
- Install dependencies from the project's requirements file.
- Validate environment variables.
- Verify MongoDB Atlas connectivity.
- Never print secrets or credentials.

### 2. FastAPI Runtime

- Start the FastAPI application.
- Verify its health endpoint.
- Verify Swagger/OpenAPI documentation.
- Check database connection and indexes.
- Test all API routers.
- Fix import, dependency injection, database, and runtime errors.

### 3. Authentication Testing

Test:

- Job seeker registration.
- Recruiter registration.
- Login and logout.
- Session persistence.
- Invalid credentials.
- Duplicate email.
- Unauthorized access.
- Suspended account access.
- Admin login and permissions.

### 4. Role and Data Isolation

Verify:

- Job seekers cannot access recruiter or admin endpoints.
- Recruiters cannot access another recruiter's jobs or applicants.
- Users cannot read or modify another user's private data.
- Only authorized admins can moderate jobs and manage accounts.
- Admin privileges cannot be obtained through public registration.

### 5. Functional Testing

Test the complete workflows:

**Job Seeker**

- Create account.
- Upload résumé.
- View profile.
- Discover Jooble and recruiter jobs.
- Save jobs.
- Track applications.
- Log out and log in again.
- Verify persistent data.

**Recruiter**

- Create account.
- Update company profile.
- Create and publish a job.
- Edit and close a listing.
- View applicants.
- Verify ownership restrictions.

**Admin**

- Log in.
- View users and recruiters.
- Suspend and reactivate accounts.
- Review recruiter job listings.
- Moderate jobs.
- Inspect audit logs.

### 6. Jooble Integration

- Test the FastAPI Jooble endpoint.
- Verify authentication and response normalization.
- Check error handling and timeouts.
- Confirm recruiter jobs and external jobs coexist.
- Verify that API keys never reach the frontend.

### 7. Frontend Integration

- Start frontend and backend together.
- Test login, registration, logout, and navigation.
- Test all three dashboards.
- Check API errors, loading states, and empty states.
- Test responsive layouts.
- Check browser console errors.

### 8. Regression and Security Audit

- Run existing Node tests.
- Run Python tests.
- Run frontend production build.
- Verify `.env` is ignored.
- Check that no secrets exist in frontend bundles.
- Verify cookie security, CORS, rate limiting, and authorization.
- Fix all discovered issues.

### Final Report

Provide:

- Tests passed and failed.
- Actual MongoDB connectivity result.
- Actual authentication test results.
- Actual role-isolation test results.
- Actual Jooble connectivity result.
- Remaining bugs and deployment blockers.

Never report a test as passed unless it was actually executed.t
