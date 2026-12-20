# ROLE: Senior Full-Stack Engineer, Product Architect & UI/UX Engineer

You are working on **RoleSync**, an existing AI-powered career analysis and job compatibility platform.

Your task is to transform the current application into a properly integrated, account-based career management platform.

This is an implementation task, not an audit or planning-only task.

You must inspect the existing codebase, understand the current architecture, and implement the required changes across the frontend and backend.

Do not unnecessarily rebuild everything from scratch. Reuse working components, existing APIs, authentication, database models, and utilities wherever appropriate. Refactor or replace broken implementations when necessary.

---

# 1. FIRST: UNDERSTAND THE EXISTING PROJECT

Before modifying anything:

1. Read the existing `FLOW.md` audit report completely.
2. Inspect the current frontend and backend structure.
3. Understand the existing authentication system.
4. Inspect existing MongoDB collections and relationships.
5. Identify existing API endpoints and their frontend usage.
6. Understand the current resume analyzer, local history, saved jobs, dashboards, and application tracking.
7. Identify duplicate implementations and disconnected workflows.

The existing project already contains:

- React 19 and Vite frontend.
- Python FastAPI backend.
- MongoDB using Motor.
- JWT-based authentication with HTTP-only cookies.
- Job seeker, recruiter, and admin roles.
- Resume extraction from PDF and TXT.
- Existing browser-side Siamese BiLSTM model.
- Keyword extraction and compatibility analysis.
- Jooble job discovery.
- Job saving and application tracking.
- Recruiter job publishing and application management.

**Important existing problems to resolve:**

- Analyzer history and saved jobs currently rely on global browser `localStorage`.
- Analyzer data is not properly connected to authenticated accounts.
- Resume persistence endpoints exist but are not properly integrated.
- Saved-job backend endpoints are disconnected from the frontend.
- The project has separate local and authenticated dashboards.
- Some UI features claim MongoDB persistence without actually using it.
- Recruiter and job-seeker workflows have incomplete UI integrations.
- API deployment paths are inconsistent.

Do not assume an existing feature works simply because its code exists. Trace and verify it.

---

# 2. PRODUCT VISION

RoleSync should become a personal career management platform.

The user should be able to:

- Create an account.
- Log in securely.
- Maintain one or multiple career profiles.
- Upload resumes.
- Enter career information manually.
- Update existing profiles.
- Maintain resume versions.
- Analyze resumes against job descriptions.
- View previous analyses.
- Track skills, keywords, education, experience, and projects.
- Discover relevant jobs.
- Save jobs.
- Track actual platform applications.
- Return later and continue exactly where they left off.

All important user data must be associated with the correct authenticated account and career profile.

The system should not behave like a temporary resume analyzer that forgets everything when the browser is refreshed.

---

# 3. USER JOURNEY AND APPLICATION FLOW

## A. Landing page

Keep the existing landing page and hero section.

Do not unnecessarily redesign or remove the current landing page.

The landing page should introduce RoleSync and explain its purpose.

It should have clear actions such as:

- Analyze My Resume
- Explore Features
- Login
- Create Account

The primary Analyze My Resume action must lead to authentication if the user is not logged in.

## B. Authentication requirement

Resume analysis and personal career management must require authentication.

Expected flow:

1. Guest visits the landing page.
2. Guest clicks Analyze My Resume.
3. Application redirects the guest to Login/Register.
4. After successful authentication, the user is redirected to the analyzer.
5. The application loads the user's existing career profiles and data.
6. The user can continue working without starting from zero.

Preserve the existing HTTP-only cookie authentication architecture where possible.

Do not store authentication tokens in localStorage.

Implement proper backend authorization. Hiding frontend controls is not sufficient.

## C. Returning user experience

When a registered user logs in again:

- Fetch their account information.
- Fetch all career profiles belonging to their account.
- Fetch their saved resumes and resume versions.
- Fetch their previous analysis reports.
- Fetch their saved jobs.
- Fetch their application history.
- Fetch relevant career information and keywords.

The user should see their previous information immediately.

Do not create a new empty profile every time someone logs in.

---

# 4. MULTIPLE CAREER PROFILES UNDER ONE ACCOUNT

This is one of the most important features.

A single authenticated account must be capable of managing multiple independent career profiles.

For example:

Account: basit@example.com

Career profiles:

- Abdul Basit — Frontend Developer
- Ali — Software Engineering Student
- Another Profile — Data Analyst

These are separate career identities managed under one login.

Each career profile must have its own:

- Full name.
- Professional headline.
- Resume.
- Resume versions.
- Skills and keywords.
- Education.
- Work experience.
- Projects.
- Certifications.
- Career preferences.
- Analysis history.
- Job matching preferences.
- Saved jobs, where appropriate.
- Application tracking records.

Data belonging to one profile must never accidentally appear in another profile.

## Profile selection

When a user has multiple profiles, provide an intuitive profile selector.

The user should be able to:

- Switch profiles.
- Create a new profile.
- Rename a profile.
- Edit profile information.
- Archive or delete a profile.
- See which profile is currently active.

Clearly distinguish the authenticated account from the career profiles managed by it.

Do not create separate login accounts for secondary profiles.

## Resume identity detection

When a user uploads a new resume, extract available identity information, especially the person's name.

Compare it with the currently selected profile and existing profiles.

Implement a practical identity-matching workflow.

Possible outcomes:

**Case 1: Same person**

If the new resume appears to belong to the currently selected profile:

Ask:

"A resume for Abdul Basit appears to have been uploaded. What would you like to do?"

Options:

- Update my existing resume.
- Keep my current resume and save this as another version.
- Cancel.

Updating must not silently destroy historical resume versions.

**Case 2: Different person**

If the detected name appears different from the selected profile:

Ask:

"This resume appears to belong to a different person. Would you like to create another career profile under your account?"

Options:

- Create a new profile.
- Upload to an existing profile.
- Cancel.

If the user chooses an existing profile, allow them to select it.

**Case 3: Uncertain identity**

If the name is missing, unreadable, or ambiguous:

Do not automatically create another profile or overwrite an existing resume.

Ask the user to confirm the intended profile.

Important:

Name comparison is only a suggestion mechanism. Names can differ because of formatting, nicknames, abbreviations, or document errors.

Never automatically merge profiles based only on a name.

For this initial implementation, identity detection can use deterministic text extraction and comparison. Do not modify or depend on the ML model for this feature.

---

# 5. RESUME MANAGEMENT AND VERSION HISTORY

Every career profile should have a resume management section.

Users should be able to:

- Upload PDF resumes.
- Upload TXT resumes.
- View their currently active resume.
- Upload a replacement resume.
- Keep previous resume versions.
- Set an older version as active.
- Delete an unwanted version.
- View upload dates and version labels.

Example:

Profile: Abdul Basit

Resume versions:

- Resume v1 — December 2026
- Resume v2 — January 2027
- Resume v3 — February 2027 — Active

A new resume should not automatically destroy the previous version.

Store the extracted resume text and relevant metadata in the backend.

Use the existing storage architecture where appropriate. If actual file storage is required, implement a suitable storage abstraction rather than storing large binary files directly in MongoDB without a clear reason.

Preserve file validation, size limits, and secure access.

---

# 6. FLEXIBLE CAREER INFORMATION INPUT

The analyzer must not force users to rely entirely on uploading a resume.

Some users may not have a properly formatted resume yet.

Allow users to build their career profile manually.

Provide a structured form with the following sections:

### Personal information

- Full name.
- Professional headline.
- Location.
- Email, where appropriate.
- LinkedIn URL.
- Portfolio URL.
- GitHub URL.

### Skills and keywords

- Technical skills.
- Programming languages.
- Frameworks.
- Tools.
- Soft skills.
- Industry keywords.
- Custom keywords.

Users must be able to add, edit, and remove individual skills.

Support tags or chips for skills.

Avoid requiring users to enter everything in one enormous text field.

### Education

- Institution.
- Degree.
- Field of study.
- Start date.
- End date.
- Grade or CGPA.
- Description.

Allow multiple education entries.

### Experience

- Job title.
- Company.
- Employment type.
- Start date.
- End date.
- Currently working checkbox.
- Responsibilities.
- Achievements.

Allow multiple experience entries.

### Projects

- Project title.
- Description.
- Technologies used.
- Project URL.
- GitHub URL.
- Role or contribution.

Allow multiple projects.

### Certifications

- Certification name.
- Issuing organization.
- Issue date.
- Credential URL.

### Career preferences

- Desired job titles.
- Preferred industries.
- Preferred locations.
- Remote, hybrid, or onsite preference.
- Employment type.
- Experience level.

All sections should support editing and saving.

Users must be able to use a combination of uploaded resume information and manually entered information.

Do not overwrite manually entered information whenever a resume is uploaded.

The system should distinguish between:

- Information extracted from a resume.
- Information entered manually.
- Information confirmed or edited by the user.

---

# 7. ANALYZER EXPERIENCE

Rework the analyzer into a proper career analysis workspace.

The analyzer should use the currently selected career profile.

Provide two primary ways to supply information:

**Option A: Upload Resume**

The user uploads an existing resume.

**Option B: Build or Edit Profile Manually**

The user enters career information through structured forms.

Users should also be able to combine both methods.

For example:

1. Upload resume.
2. Extract skills, education, experience, and projects.
3. Display extracted information.
4. Allow the user to review and edit it.
5. Save confirmed information to their career profile.

The system must not silently treat extracted information as verified.

## Job description input

Allow users to:

- Paste a job description.
- Enter a job title.
- Provide a company name.
- Optionally select a job from RoleSync discovery.

The existing analyzer should remain functional.

Do not remove existing useful analysis functionality.

For now, preserve the existing ML inference and compatibility logic.

We will improve the ML model, training, accuracy, and data pipeline in a separate phase.

---

# 8. ANALYSIS HISTORY

Every completed analysis must be saved to the authenticated user's selected career profile.

Each analysis record should contain:

- Account ID.
- Career profile ID.
- Resume version ID, where applicable.
- Job title.
- Company name, if available.
- Job description or appropriate stored snapshot.
- Analysis date.
- Compatibility score.
- Detected skills.
- Matched skills.
- Missing skills.
- Relevant experience.
- Education information.
- Analysis result.
- Model/version metadata, where available.

The user should be able to:

- View previous analyses.
- Open an individual report.
- Compare different reports.
- Filter by date.
- Filter by job title or company.
- Delete an analysis.
- Re-run an analysis with updated profile information.

Historical reports should preserve the information used at the time of analysis. Updating a resume must not silently rewrite old reports.

Do not store unnecessary duplicate data.

---

# 9. SAVED JOBS AND APPLICATION TRACKING

Connect existing saved-job functionality to authenticated accounts.

Saved jobs must be stored in MongoDB and associated with the correct account and career profile where appropriate.

Users should be able to:

- Save a job.
- Unsave a job.
- View saved jobs.
- Filter saved jobs.
- View job details.
- Track actual applications.

Clearly distinguish between:

1. Saved job.
2. External application.
3. Application submitted through RoleSync.
4. Application status.

Jooble jobs are external listings.

Clicking an external Apply Now link must not falsely create an application submitted through RoleSync.

If the user applies externally, optionally let them record that they applied externally, including the date and external URL.

For platform jobs, preserve the existing application system and connect it properly to the frontend.

Use clear statuses such as:

- Saved.
- Applied.
- Under Review.
- Shortlisted.
- Interview.
- Rejected.
- Accepted.
- Withdrawn.

Do not confuse locally selected tracking labels with actual recruiter-updated application statuses.

---

# 10. DASHBOARD EXPERIENCE

Unify the existing local career dashboard and authenticated account dashboard into a coherent experience.

The job-seeker dashboard should include:

### Overview

- Active career profile.
- Current resume.
- Total analyses.
- Saved jobs.
- Applications.
- Recent activity.

### Career Profiles

- List of profiles.
- Profile selector.
- Create profile action.
- Profile completion information.

### Resume Center

- Active resume.
- Previous resume versions.
- Upload and replace actions.

### Analysis History

- Previous analysis reports.
- Scores.
- Job titles.
- Dates.
- Report details.

### Skills

- Technical skills.
- Missing skills.
- Frequently matched skills.
- Career development opportunities.

### Job Discovery

- Relevant job listings.
- Saved jobs.
- Search and filters.

### Applications

- Actual application records.
- Application statuses.
- Application history.

Keep the interface clean and avoid overcrowding the dashboard.

---

# 11. BACKEND AND DATABASE IMPLEMENTATION

Implement the frontend and backend together.

Do not create a frontend that only looks functional while storing data in localStorage.

The backend must be the source of truth for authenticated user data.

Inspect and extend the existing FastAPI and MongoDB architecture.

Design a proper relationship between:

- Users.
- Career profiles.
- Resume versions.
- Analysis results.
- Saved jobs.
- Job listings.
- Applications.
- Notifications.

A suggested logical structure:

users

- \_id
- email
- passwordHash
- role
- accountStatus
- createdAt

career_profiles

- \_id
- userId
- name
- headline
- location
- contact information
- skills
- education
- experience
- projects
- certifications
- careerPreferences
- createdAt
- updatedAt

resume_versions

- \_id
- userId
- profileId
- file metadata
- extractedText
- versionLabel
- isActive
- createdAt

analysis_results

- \_id
- userId
- profileId
- resumeVersionId
- job information
- analysis snapshot
- compatibility score
- matched skills
- missing skills
- result
- createdAt

saved_jobs

- \_id
- userId
- profileId
- jobId or external job snapshot
- source
- createdAt

applications

- \_id
- userId
- profileId
- jobId
- application source
- status
- application history
- createdAt
- updatedAt

This is a logical starting point, not a requirement to duplicate collections that already exist.

Inspect existing models first and evolve them carefully.

## Backend requirements

- Implement complete CRUD operations for career profiles.
- Implement resume version management.
- Implement analysis history persistence.
- Implement saved-job persistence.
- Implement profile-specific data retrieval.
- Implement correct ownership validation.
- Ensure a user cannot access another user's profiles or records.
- Add pagination where appropriate.
- Add server-side validation.
- Add useful error responses.
- Add database indexes for frequently queried fields.
- Handle duplicate records appropriately.
- Preserve existing authentication and role-based authorization.
- Ensure account and profile deletion behavior is deliberate and safe.

Every endpoint must verify both account ownership and, where applicable, career profile ownership.

Never trust a profile ID supplied by the frontend without checking that it belongs to the authenticated user.

---

# 12. FRONTEND AND BACKEND INTEGRATION

The existing frontend API client must be updated to support the new functionality.

Create or extend clean API methods for:

- Authentication.
- Current user.
- Career profiles.
- Resume versions.
- Analysis history.
- Saved jobs.
- Applications.
- Job discovery.
- Notifications.

Remove disconnected API implementations and duplicate routes where appropriate.

All authenticated data should be fetched through the backend.

Use loading, empty, success, and error states.

When saving data:

- Show a loading state.
- Show success feedback only after the server confirms success.
- Display useful errors when saving fails.
- Do not silently swallow persistence errors.

Use appropriate state management and avoid unnecessary duplicate requests.

Ensure the application works after refresh and after logging out and logging in again.

## Local storage migration

The existing application may already have local records under keys such as `cmHistory` and `cmSavedJobs`.

Do not simply discard them.

Implement a safe migration strategy where appropriate:

- Detect existing local records.
- Offer the authenticated user the option to import them.
- Associate imported records with an explicitly selected career profile.
- Prevent accidental duplicate imports.
- Do not import another user's potentially shared browser data without confirmation.
- Clear or isolate legacy data only after successful migration and appropriate user consent.

---

# 13. UI/UX QUALITY REQUIREMENTS

This must feel like a professional career platform, not a generic AI-generated dashboard.

Preserve the existing RoleSync visual identity where it is already good.

Improve consistency across pages.

Requirements:

- Professional typography.
- Clear information hierarchy.
- Consistent spacing.
- Reusable components.
- Responsive desktop, tablet, and mobile layouts.
- Accessible forms and controls.
- Useful empty states.
- Clear validation messages.
- Good loading states.
- Confirmation before destructive actions.
- Consistent navigation.
- Proper active states.
- No fake buttons or decorative controls that do nothing.

Use the existing styling system and CSS variables where possible.

Do not introduce unnecessary UI libraries.

Avoid excessive gradients, random colors, oversized cards, and generic dashboard templates.

The landing page should remain a polished introduction to RoleSync.

The authenticated experience should feel like a focused career workspace.

---

# 14. RECRUITER AND ADMIN FUNCTIONALITY

Do not break existing recruiter and admin functionality while implementing the job-seeker experience.

Inspect and complete existing workflows where practical.

Recruiters should be able to:

- Manage their company profile.
- Publish jobs.
- Edit and close their jobs.
- View applicants.
- Review applications.
- Update application statuses.

Job seekers should be able to see recruiter-updated statuses.

Admins should be able to:

- View users.
- Moderate jobs.
- Manage account status.
- Access the existing administrative dashboard.

Keep role-based permissions enforced by the backend.

Do not give job seekers access to recruiter or admin operations.

---

# 15. SECURITY AND DATA INTEGRITY

Review and fix relevant security issues identified in `FLOW.md`.

Pay particular attention to:

- User data isolation.
- Career profile ownership.
- Resume access permissions.
- JWT validation.
- Malformed token handling.
- Authentication rate limiting.
- CSRF protection appropriate to cookie authentication.
- File upload validation.
- Input validation.
- Password handling.
- API error handling.
- Database consistency.
- Duplicate profile and resume creation.
- Safe deletion of related records.

Never expose passwords, password hashes, session secrets, or private resume data in API responses or logs.

Do not claim data is permanently saved unless the backend confirms persistence.

---

# 16. ML MODEL SCOPE — IMPORTANT

Do not retrain, replace, modify, or redesign the existing Siamese BiLSTM model in this implementation phase.

Do not change:

- Model architecture.
- Model weights.
- Training dataset.
- Vocabulary.
- Encoder assets.
- Inference algorithm.
- Compatibility scoring logic.

Keep the existing model working.

You may refactor the surrounding application code so the analyzer receives information from the selected career profile.

You may improve how data is prepared and passed into the existing analyzer, provided that the model itself remains unchanged.

The following belong to a later phase:

- Model retraining.
- New datasets.
- Better skill extraction models.
- Embeddings.
- Improved semantic matching.
- Model evaluation.
- Accuracy optimization.
- ML pipeline redesign.

For now, concentrate on product architecture, frontend, backend, database, and user workflows.

---

# 17. IMPLEMENTATION ORDER

Work in the following order. Do not jump randomly between unrelated features.

### Phase 1 — Architecture and foundation

- Read FLOW.md.
- Understand the existing architecture.
- Identify existing reusable code.
- Design the account-to-career-profile relationship.
- Plan the required database changes.
- Identify API and deployment issues.

### Phase 2 — Career profile backend

- Implement career profile models.
- Implement profile CRUD.
- Add ownership validation.
- Support multiple profiles per account.
- Add manual profile information fields.

### Phase 3 — Resume management

- Implement resume upload and storage.
- Implement extracted text persistence.
- Implement resume version history.
- Implement active resume selection.
- Implement identity detection and confirmation workflow.

### Phase 4 — Analyzer integration

- Require authentication.
- Connect the analyzer to the active profile.
- Support resume upload and manual input.
- Preserve existing analysis logic.
- Save completed analyses to MongoDB.
- Load previous reports.

### Phase 5 — Saved jobs and applications

- Connect existing saved-job APIs.
- Add user/profile ownership.
- Integrate platform applications.
- Clarify external application tracking.
- Complete status updates and history.

### Phase 6 — Dashboard integration

- Unify the two existing dashboards.
- Add profile management.
- Add resume center.
- Add analysis history.
- Add saved jobs and applications.
- Add skills and career overview.

### Phase 7 — Recruiter and admin integration

- Complete missing recruiter UI actions.
- Complete job-seeker status views.
- Complete admin moderation controls.
- Preserve backend authorization.

### Phase 8 — Reliability and testing

- Fix deployment/API routing.
- Verify database operations.
- Test authentication.
- Test multiple profiles.
- Test resume versioning.
- Test analysis persistence.
- Test saved jobs and applications.
- Test data isolation.
- Test frontend builds.
- Run backend tests.
- Fix regressions.

---

# 18. TESTING REQUIREMENTS

Do not consider a feature complete simply because the UI renders.

Verify real workflows.

At minimum, test these scenarios:

**Scenario 1: New user**

1. Register.
2. Log in.
3. Open analyzer.
4. Create a career profile.
5. Upload a resume.
6. Confirm extracted information.
7. Save the profile.
8. Run an analysis.
9. Log out.
10. Log back in.
11. Confirm the profile, resume, and report still exist.

**Scenario 2: Existing user updates resume**

1. Log in.
2. Open existing profile.
3. Upload a new resume with the same identity.
4. Choose Update Existing Resume.
5. Confirm a new resume version is created.
6. Confirm previous versions remain accessible.
7. Confirm old analysis reports remain unchanged.

**Scenario 3: Different person**

1. Log in.
2. Select an existing profile.
3. Upload a resume with a different name.
4. Confirm the application asks whether to create another profile.
5. Create the second profile.
6. Confirm both profiles have separate data.
7. Switch between profiles.
8. Confirm no information leaks between them.

**Scenario 4: Manual profile creation**

1. Log in.
2. Create a profile without uploading a resume.
3. Add skills.
4. Add education.
5. Add experience.
6. Add projects.
7. Save.
8. Refresh.
9. Confirm the information remains.

**Scenario 5: Account isolation**

1. Create two separate user accounts.
2. Add career data to the first account.
3. Log out.
4. Log into the second account.
5. Confirm the second account cannot access the first account's data.

**Scenario 6: Saved jobs and applications**

1. Save a job.
2. Refresh.
3. Confirm it remains saved.
4. Log out and back in.
5. Confirm it remains associated with the correct profile.
6. Submit a platform application.
7. Confirm the application appears in history.
8. Confirm external applications are not falsely represented as platform submissions.

Run the existing tests and add new tests for the implemented functionality.

Do not invent successful test results.

If a test cannot be run because of unavailable services or credentials, clearly report it.

---

# 19. IMPLEMENTATION RULES

These instructions are mandatory:

1. Implement actual working functionality, not just visual mockups.
2. Do not replace the existing project with a new boilerplate application.
3. Do not delete working functionality without a clear reason.
4. Do not leave disconnected frontend and backend features.
5. Do not use mock data as a substitute for real database integration.
6. Do not store authenticated user data in global localStorage.
7. Do not make frontend-only authorization decisions.
8. Do not automatically overwrite resumes or merge profiles.
9. Do not modify the ML model in this phase.
10. Do not make unnecessary technology changes.
11. Do not introduce unnecessary dependencies.
12. Do not claim that an API, database, or workflow works without verification.
13. Maintain readable, modular, maintainable code.
14. Reuse shared components and avoid duplicating business logic.
15. Keep the application responsive.
16. Preserve environment variables and never expose secrets.
17. Update documentation when architecture or setup changes.

If an existing implementation conflicts with the required behavior, explain the conflict briefly and implement the safest reasonable solution.

Do not stop after producing an implementation plan. Continue with the actual code changes.

---

# 20. FINAL DELIVERABLE

After implementation, provide an updated `FLOW.md` or a clearly named implementation report.

It must include:

- What was changed.
- What was added.
- What was removed or refactored.
- Updated architecture.
- Updated database relationships.
- New and modified API endpoints.
- Frontend/backend integration details.
- Authentication and authorization behavior.
- Resume and career profile workflows.
- Analysis persistence behavior.
- Saved job and application behavior.
- Tests executed and their actual results.
- Remaining bugs.
- Features that still require external credentials or services.
- Any deployment configuration changes.
- Exact commands required to run the frontend and backend.

Also provide a concise summary of the final project status.

**Definition of done:**

A user can register, log in, manage multiple independent career profiles, upload and version resumes, manually enter career information, analyze job descriptions using the existing ML implementation, revisit previous reports, save jobs, and track applications.

All relevant information must persist in MongoDB and remain correctly isolated by account and career profile.

The frontend and backend must operate as one coherent product.

The ML model must remain unchanged during this phase.

Start by inspecting `FLOW.md` and the actual codebase. Then implement the changes in the order described above.
