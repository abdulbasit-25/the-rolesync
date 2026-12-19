# ROLE: Senior Software Architect, Full-Stack Auditor & QA Engineer

You are assigned to perform a COMPLETE END-TO-END TECHNICAL AND FUNCTIONAL AUDIT of my software project, **RoleSync – AI Job Application Compatibility Predictor**.

Your task is to inspect the entire codebase and produce a detailed `FLOW.md` file that documents exactly how the software currently works, what is incomplete, what is fake, what is broken, and what needs to be improved.

**IMPORTANT: This is an AUDIT ONLY. Do not modify, rewrite, refactor, delete, or fix any code. Your first responsibility is to understand and document the existing system accurately.**

I do not want assumptions, generic suggestions, or a superficial code review. I want evidence-based findings from the actual source code.

---

# PHASE 1: COMPLETE PROJECT STRUCTURE ANALYSIS

Inspect the entire repository, including:

- Frontend components and pages.
- Backend routes and controllers.
- Models and database schemas.
- Authentication and authorization.
- Middleware.
- API integrations.
- AI/ML integration.
- Resume upload and parsing functionality.
- Job matching logic.
- Job application functionality.
- Saved jobs.
- User profiles.
- Database operations.
- Environment variables and configurations.
- Error handling and validation.
- Third-party services.
- Any other modules or utilities.

Identify the purpose of every major folder, component, route, model, and service.

Do not skip files simply because their names seem unimportant.

---

# PHASE 2: FUNCTIONALITY AUDIT

For EVERY feature in the application, determine its actual implementation status.

Classify each feature into one of these categories:

- **WORKING:** Implemented and verified through its actual execution path.
- **PARTIALLY WORKING:** Some functionality exists, but important parts are missing.
- **FRONTEND ONLY:** UI exists, but no functional backend integration.
- **MOCK / FAKE:** Uses hardcoded responses, dummy records, simulated operations, or placeholder functionality.
- **STATIC DATA:** Information is predefined rather than dynamically retrieved or calculated.
- **BROKEN:** Implementation exists but does not work correctly.
- **MISSING:** Feature is expected but has no implementation.
- **UNVERIFIED:** Cannot be confirmed without additional configuration, credentials, or runtime access.

For each feature, explain:

1. What the user sees.
2. What happens when the user interacts with it.
3. Which frontend component handles it.
4. Which API endpoint is called.
5. Which backend controller processes it.
6. Which database model or collection is involved.
7. Whether data is actually saved.
8. Whether data persists after refresh or logout.
9. Whether authentication is required.
10. Whether the complete workflow works.

Never label something WORKING merely because a button, page, API route, or function exists.

---

# PHASE 3: COMPLETE USER FLOW ANALYSIS

Document the complete user journey from beginning to end.

### A. Guest User (Not Logged In)

Investigate:

- Can a guest upload a resume?
- Can they analyze a resume?
- Is the uploaded resume stored permanently or temporarily?
- Are analysis results saved?
- Can they view previous analyses?
- Can they browse available jobs?
- Can they view job details?
- Can they save jobs without authentication?
- Can they apply without authentication?
- Can they access protected pages?
- What happens when they refresh the browser?
- What happens when they close and reopen the application?

Identify every action that should require authentication but currently does not.

### B. Registered User

Investigate:

- Registration.
- Login.
- Logout.
- Token generation.
- Access token and refresh token handling, if implemented.
- Session persistence.
- User profile creation.
- Resume upload and storage.
- Resume analysis history.
- Job recommendations.
- Job matching.
- Saving and unsaving jobs.
- Job application.
- Application history.
- Application status tracking.
- User-specific data retrieval.
- Data persistence across sessions.

Verify whether each user's data is isolated from other users.

### C. Complete Job Application Flow

Trace the workflow:

1. User discovers a job.
2. User opens job details.
3. User checks compatibility score.
4. User saves the job.
5. User logs in if required.
6. User applies for the job.
7. Application information is submitted.
8. Backend validates the request.
9. Application record is created.
10. Application is associated with the correct user and job.
11. User can view the application in their dashboard.
12. User can track its status.

Identify every missing connection in this process.

---

# PHASE 4: AUTHENTICATION & AUTHORIZATION AUDIT

Pay special attention to the difference between guest and authenticated functionality.

Create a complete table of every important action and whether authentication is required.

Check:

- Is authentication enforced on the backend or only hidden in the frontend?
- Can an unauthenticated user call protected endpoints directly?
- Can one user access another user's resume?
- Can one user access another user's applications?
- Can one user modify another user's saved jobs?
- Are ownership checks implemented?
- Are authorization middleware and role checks actually applied?
- Are passwords securely hashed?
- Are JWTs verified correctly?
- Are expired tokens handled?
- Are sensitive routes protected?

Identify security and access-control weaknesses.

---

# PHASE 5: API & ENDPOINT AUDIT

Inspect every backend endpoint.

Create a comprehensive API inventory containing:

| Method | Endpoint | Purpose | Authentication | Controller | Database Operation | Status |
| ------ | -------- | ------- | -------------- | ---------- | ------------------ | ------ |

For every endpoint, determine:

- Is the route registered?
- Is the controller implemented?
- Is the controller actually connected to the route?
- Does the endpoint return real data?
- Does it read from the database?
- Does it write to the database?
- Does it update existing records?
- Does it delete records?
- Does it have proper validation?
- Does it handle errors?
- Does it return appropriate HTTP status codes?
- Does it enforce authentication and authorization?

Explicitly identify:

- Empty endpoints.
- Placeholder endpoints.
- Routes with no controller.
- Controllers that are never called.
- Frontend API calls with no matching backend route.
- Backend routes that are never used by the frontend.
- Incorrect HTTP methods.
- Missing request parameters.
- Missing response fields.
- Inconsistent API response structures.
- Endpoints that return hardcoded or dummy data.

Do not confuse an endpoint returning HTTP 200 with an endpoint functioning correctly.

---

# PHASE 6: DATABASE & DATA PERSISTENCE AUDIT

Investigate the complete data lifecycle.

Identify all database collections, models, schemas, and relationships.

For each entity, document:

- What information is stored?
- Which user owns the record?
- Which fields are required?
- Which fields are optional?
- Are references and relationships correct?
- Are records actually created?
- Are records retrieved correctly?
- Are updates persisted?
- Are deletions implemented?
- Are duplicate records possible?
- Is data lost after logout or refresh?
- Are there any orphaned records?

Pay special attention to:

1. Users.
2. Resumes.
3. Resume analysis results.
4. Jobs.
5. Saved jobs.
6. Job applications.
7. Application status/history.
8. Any additional entities.

Identify data that currently exists only in:

- React state.
- Local storage.
- Session storage.
- Hardcoded JavaScript arrays.
- Mock JSON files.
- Temporary variables.
- In-memory backend storage.

Clearly distinguish permanent database persistence from temporary client-side storage.

---

# PHASE 7: AI & JOB MATCHING AUDIT

Since this is an AI-powered job compatibility predictor, investigate whether the AI functionality is genuinely implemented.

Check:

- Resume parsing.
- Skill extraction.
- Experience extraction.
- Education extraction.
- Job description processing.
- Skill matching.
- Compatibility score calculation.
- Recommendation generation.
- Missing skill identification.
- AI API integration, if applicable.
- ML model integration, if applicable.

Determine whether results are generated through:

- A genuine AI/ML model.
- External AI API calls.
- Rule-based algorithms.
- Keyword matching.
- Hardcoded scores.
- Randomly generated values.
- Mock responses.

Document the exact scoring or matching mechanism wherever possible.

Identify whether the system actually compares a user's resume against individual job descriptions or simply displays predefined compatibility scores.

---

# PHASE 8: FRONTEND & BACKEND INTEGRATION

Trace every important frontend interaction to its backend implementation.

Identify:

- Buttons that do nothing.
- Forms that do not submit.
- Forms that only update local state.
- API calls that fail or are never triggered.
- Incorrect API URLs.
- Missing loading states.
- Missing error messages.
- Missing success feedback.
- Data that does not refresh after mutations.
- Dashboard statistics that are hardcoded.
- Pages displaying placeholder content.
- Broken navigation.
- Inconsistent state management.
- Missing empty states.

Determine whether the frontend and backend are genuinely integrated or merely designed to look connected.

---

# PHASE 9: INDUSTRY STANDARDS & WORKFLOW VALIDATION

Evaluate the application against standard practices for a real-world job portal and resume-matching platform.

For example:

- A guest may browse publicly available jobs.
- A guest should not permanently save a job without an account.
- A guest should not submit an authenticated job application.
- A guest may be allowed to upload a resume for a temporary preview or analysis, but persistent history should be associated with an authenticated user.
- A registered user should have their own saved jobs.
- A registered user should have their own resume records.
- A registered user should have their own application history.
- Applying should create a persistent application record.
- Application records should reference the correct user and job.
- Users should not access or modify another user's private records.
- Dashboard information should be based on actual database records.
- AI compatibility scores should be generated using a documented and consistent process.

These are baseline expectations, not assumptions about the current implementation.

Compare the actual system against these expectations.

Identify workflows that violate these standards and explain why.

---

# PHASE 10: TESTING & VERIFICATION

Where possible, verify functionality through actual execution.

Use:

- Existing tests.
- API requests.
- Backend execution.
- Frontend execution.
- Database inspection, if available.
- Code-level tracing.

Do not perform destructive operations on production data.

Do not invent test results.

If a feature cannot be executed because credentials, environment variables, database access, or external services are unavailable, mark it UNVERIFIED and explain what is required to verify it.

Distinguish between:

- Verified through execution.
- Verified through code inspection.
- Inferred from implementation.
- Not verifiable.

---

# FINAL DELIVERABLE: FLOW.md

Create a detailed Markdown file named exactly:

FLOW.md

This file must serve as the complete technical and functional documentation of the current state of RoleSync.

Use the following structure:

1. Project Overview.
2. Technology Stack.
3. Complete Project Architecture.
4. Project Folder and File Analysis.
5. All Existing Features.
6. Complete Guest User Flow.
7. Complete Registered User Flow.
8. Authentication and Authorization Flow.
9. Resume Upload and Analysis Flow.
10. AI Job Matching Flow.
11. Job Discovery Flow.
12. Save Job Flow.
13. Job Application Flow.
14. User Dashboard Flow.
15. Database Architecture and Relationships.
16. Data Persistence Analysis.
17. Complete API Endpoint Inventory.
18. Frontend-to-Backend Integration Map.
19. Static Data and Hardcoded Values.
20. Fake, Mock and Placeholder Functionality.
21. Missing and Empty Endpoints.
22. Broken Buttons, Forms and Interactions.
23. Security and Authorization Issues.
24. Workflow and Industry Standard Violations.
25. Error Handling and Validation.
26. Testing and Verification Results.
27. Critical Issues.
28. Major Issues.
29. Minor Issues.
30. Recommended Improvements.
31. Missing Features.
32. Final System Assessment.

For every identified issue, include:

- Issue ID.
- Feature/module.
- Exact file path.
- Relevant function, component, route, or endpoint.
- Current behavior.
- Expected behavior.
- Why it is a problem.
- Severity: Critical / High / Medium / Low.
- Recommended solution.

Include Mermaid diagrams wherever useful, especially for:

- Overall system architecture.
- Guest user journey.
- Registered user journey.
- Authentication flow.
- Resume upload and analysis.
- Job matching.
- Save job workflow.
- Job application workflow.
- Database relationships.

---

# IMPORTANT AUDITING RULES

1. Inspect the actual source code before documenting anything.
2. Do not assume that a feature works because its UI exists.
3. Do not assume that an API works because a route exists.
4. Do not assume that data is saved because it appears on the dashboard.
5. Do not assume that authentication is secure because a login page exists.
6. Identify frontend-only functionality separately from backend functionality.
7. Identify temporary data separately from persistent database records.
8. Identify hardcoded values separately from dynamically generated values.
9. Identify unused code and disconnected modules.
10. Never invent missing endpoints, files, database fields, or functionality.
11. Every finding must have a specific code reference or clearly state that it is an observation requiring runtime verification.
12. If something is implemented correctly, document that too. Do not produce a report consisting only of problems.
13. Do not modify application code during this audit.
14. Do not silently fix anything.
15. Do not give vague recommendations such as "improve authentication." Explain precisely what is wrong and what should change.

# FINAL OBJECTIVE

I want to understand EXACTLY what I have built.

After reading FLOW.md, another developer should be able to understand:

- What RoleSync actually does.
- How every major feature works.
- Which features are genuinely functional.
- Which features are fake or simulated.
- Which information is static.
- Which actions require login.
- Which actions incorrectly work without login.
- Which information is permanently saved.
- Which information disappears.
- Which API endpoints are implemented, missing, empty, or disconnected.
- Which database operations are functional.
- Which user workflows are incomplete.
- What security problems exist.
- What needs to be fixed before this can be considered a complete software project.

**Accuracy is more important than making the project look good. Be brutally honest, technically precise, and evidence-driven.**

Create FLOW.md in the project root. Do not modify any other project files.
