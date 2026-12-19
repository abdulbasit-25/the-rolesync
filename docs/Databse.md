# CareerMatch — Multi-Role Platform, Authentication & MongoDB Atlas Integration

Act as a senior full-stack software architect and engineer.

Transform the existing CareerMatch application into a secure, multi-user career platform with three distinct roles: Job Seeker, Recruiter, and Admin.

Use **MongoDB Atlas as the primary database** and implement proper authentication, authorization, role-based dashboards, and data isolation.

This is an extension of the existing CareerMatch project. Do not rebuild it from scratch or remove existing functionality.

# 1. Understand the Existing Application First

Before coding:

- Inspect the entire project structure.
- Understand the existing React/Vite frontend.
- Inspect the current backend and API routes.
- Review the existing Jooble integration.
- Inspect résumé extraction, compatibility scoring, job discovery, saved jobs, application tracking, and dashboard functionality.
- Identify existing localStorage usage.
- Review environment variables and deployment configuration.
- Identify the current routing and styling architecture.

Create a brief implementation plan before making changes.

Preserve the existing functionality and visual identity.

# 2. Technology Architecture

Use the existing technology stack wherever possible.

Core requirements:

- Frontend: Existing React/Vite application.
- Database: MongoDB Atlas.
- Database integration: Mongoose.
- Backend: Existing Node.js server or Vercel-compatible serverless API architecture.
- Authentication: Secure server-side authentication with hashed passwords and session management.
- Authorization: Role-based access control.
- External job source: Existing Jooble integration.
- Deployment: Vercel-compatible architecture.

Do not expose MongoDB credentials, Jooble API keys, or authentication secrets in frontend code.

Use environment variables:

```env
MONGODB_URI=
JOOBLE_API_KEY=
SESSION_SECRET=
ADMIN_EMAIL=
```

Create a `.env.example` with placeholders only.

Never commit `.env` or credentials to Git.

# 3. Three User Roles

Implement three distinct roles.

## A. Job Seeker

Anyone can register as a Job Seeker.

Registration fields:

- Full name
- Email
- Password
- Confirm password
- Account type: Job Seeker

After registration, the user should be able to log in and access a personalized dashboard.

### Job Seeker capabilities

**Personal Profile**

- View and edit personal information.
- Upload and replace résumé.
- Store extracted résumé information.
- Manage skills, education, projects, and experience.
- View their career profile.

**Job Discovery**

- Discover external jobs from Jooble.
- Discover jobs posted directly by recruiters on CareerMatch.
- Search by title, skills, company, and location.
- Filter by job type, experience, and remote/on-site options where supported.
- View job details.
- See résumé-to-job compatibility scores.
- See matched and missing skills.
- Understand why a job is recommended.

**Saved Jobs**

- Save and unsave jobs.
- View saved jobs.
- Keep saved jobs associated with their account.

**Application Tracking**

Allow users to track their applications using statuses:

- Saved
- Planning to Apply
- Applied
- Interview
- Rejected
- Offer

Users should be able to update their status and add private notes.

**Career Dashboard**

Display personalized information:

- Résumé profile
- Recommended jobs
- Discovered jobs
- Saved jobs
- Application statistics
- Frequently missing skills
- Recent activity

A user must only be able to access their own private data.

## B. Recruiter

Anyone can register as a Recruiter.

Registration fields:

- Full name
- Work email
- Password
- Confirm password
- Company name
- Company website (optional)
- Company description (optional)
- Account type: Recruiter

Create a separate Recruiter Dashboard.

### Recruiter capabilities

**Recruiter Profile**

- View and edit recruiter information.
- Manage company information.
- Upload a company logo if supported.
- View account verification status.

**Job Management**

Recruiters can:

- Create job listings.
- Edit their own job listings.
- Save drafts.
- Publish jobs.
- Pause or close listings.
- Delete their own listings.
- View published jobs.
- See listing performance.

Job creation fields:

- Job title
- Company name
- Job description
- Required skills
- Preferred skills
- Experience requirements
- Education requirements
- Employment type
- Salary range (optional)
- Location
- Remote/hybrid/on-site arrangement
- Application URL or application instructions
- Application deadline (optional)

**Applicant Management**

For CareerMatch-hosted applications:

- View applicants for their own jobs.
- View submitted applicant profiles.
- View applicant résumés only when authorized.
- Review application details.
- Update application status.
- Add internal recruiter notes.

Recruiters must never access another recruiter's private applicants or job management functions.

Do not pretend that external Jooble jobs support applicant management through CareerMatch. External applications should direct users to the original application source.

## C. Admin

Admin is a separate, privileged account.

**Important: Do not allow users to select Admin during public registration.**

Admin accounts must be created through a secure, controlled process, such as a protected seed script or manually configured initial administrator.

Never rely on a frontend role selector to grant administrative privileges.

### Admin Dashboard

Provide a centralized platform management interface.

**User Management**

- View all registered job seekers.
- Search and filter users.
- View user profiles.
- View account creation dates and activity.
- Suspend or reactivate accounts.
- Delete accounts with appropriate safeguards.

**Recruiter Management**

- View all recruiters.
- View company profiles.
- Review recruiter account status.
- Verify or reject recruiter verification requests.
- Suspend or reactivate recruiters.

**Job Management**

- View all platform jobs.
- Distinguish Jooble jobs from recruiter-posted jobs.
- Search and filter job listings.
- Review reported jobs.
- Approve, reject, suspend, or remove recruiter-posted listings.
- View job publication status.

**Platform Monitoring**

- Total registered users.
- Total recruiters.
- Total published jobs.
- External jobs discovered.
- Total applications.
- Recent registrations.
- Recent job publications.
- Reported content.
- Platform activity.

**Admin Activity**

- Record important administrative actions.
- Keep an audit trail of suspensions, deletions, job moderation, and account verification.
- Display useful timestamps and affected records.

Admin should be able to observe and manage the platform without unnecessarily accessing private user information.

Do not give admins the ability to change user passwords or impersonate users without a separately designed, audited process.

# 4. MongoDB Atlas Database Design

Design a clean, scalable MongoDB database.

Use separate collections where appropriate.

Suggested collections:

### Users

```js
{
  _id,
  name,
  email,
  passwordHash,
  role: "job_seeker" | "recruiter" | "admin",
  accountStatus: "active" | "suspended",
  emailVerified,
  createdAt,
  updatedAt
}
```

### JobSeekerProfiles

```js
{
  _id,
  userId,
  phone,
  location,
  headline,
  bio,
  skills: [],
  education: [],
  experience: [],
  projects: [],
  resume: {
    fileName,
    fileUrl,
    extractedText,
    uploadedAt
  },
  createdAt,
  updatedAt
}
```

### RecruiterProfiles

```js
{
  (_id,
    userId,
    companyName,
    companyWebsite,
    companyDescription,
    companyLogo,
    verificationStatus,
    createdAt,
    updatedAt);
}
```

### Jobs

Support both external API jobs and recruiter-created jobs.

```js
{
  _id,
  source: "jooble" | "recruiter",
  externalId,
  recruiterId,
  title,
  company,
  description,
  location,
  employmentType,
  experienceLevel,
  requiredSkills: [],
  preferredSkills: [],
  salary,
  applicationUrl,
  applicationDeadline,
  status: "draft" | "pending" | "published" | "paused" | "closed" | "rejected",
  createdAt,
  updatedAt
}
```

External jobs must preserve their original source and application URL.

Avoid duplicate external jobs using appropriate source identifiers and database indexes.

### SavedJobs

```js
{
  (_id, userId, jobId, savedAt);
}
```

### Applications

```js
{
  (_id,
    userId,
    jobId,
    recruiterId,
    status,
    coverLetter,
    notes,
    appliedAt,
    updatedAt);
}
```

### Notifications

```js
{
  (_id, userId, title, message, type, read, createdAt);
}
```

### AdminLogs

```js
{
  (_id, adminId, action, targetType, targetId, details, createdAt);
}
```

Adjust these schemas where necessary after inspecting the existing implementation.

Create appropriate indexes for email uniqueness, job searches, recruiter ownership, and user-specific records.

Use Mongoose validation and references where appropriate.

# 5. Authentication and Security

Implement secure authentication.

Requirements:

- User registration.
- Recruiter registration.
- Login.
- Logout.
- Session persistence.
- Password hashing using Argon2id or bcrypt.
- Secure HTTP-only cookies.
- Appropriate SameSite and Secure cookie settings.
- Session expiration.
- Protected routes.
- Server-side role verification.
- Email uniqueness.
- Input validation.
- Rate limiting for authentication endpoints.
- Protection against brute-force login attempts.
- Secure error handling.
- Authorization checks on every protected backend operation.

Never store plain-text passwords.

Never trust a role supplied by the browser.

The backend must identify the authenticated user from a verified session.

Use ownership checks to prevent users and recruiters from accessing other people's data.

# 6. Role-Based Navigation

After login, redirect users to the correct dashboard.

| Role       | Dashboard              |
| ---------- | ---------------------- |
| Job Seeker | `/dashboard`           |
| Recruiter  | `/recruiter/dashboard` |
| Admin      | `/admin/dashboard`     |

Public pages:

- Home
- Login
- Register
- Job Discovery (public job browsing, if appropriate)
- Job Details

Job seeker pages:

- My Profile
- Analyzer
- Discover Jobs
- Saved Jobs
- My Applications
- Dashboard
- Settings

Recruiter pages:

- Recruiter Dashboard
- Company Profile
- Post a Job
- Manage Jobs
- Applicants
- Settings

Admin pages:

- Admin Dashboard
- Users
- Recruiters
- Jobs
- Applications
- Reports
- Activity Logs
- Platform Settings

Hide navigation items that do not belong to the current role, but remember that frontend hiding is not authorization. Enforce every permission on the backend.

# 7. Combine Jooble Jobs and Recruiter Jobs

CareerMatch must support two job sources:

**Source 1: Jooble**

- Fetch external jobs through the existing secure `/api/jobs` backend.
- Preserve API credentials server-side.
- Normalize Jooble responses.
- Avoid duplicate results.
- Cache where appropriate.
- Preserve source links.
- Do not allow users or recruiters to modify external job records.

**Source 2: Recruiter Posts**

- Recruiters create jobs through CareerMatch.
- Store job listings in MongoDB Atlas.
- Allow authorized recruiters to manage only their own listings.
- Allow admin moderation.
- Display approved and published listings in Discover Jobs.

**Unified Discover Jobs Experience**

Present both sources in one searchable job discovery interface.

Provide filters for:

- Job title
- Skills
- Location
- Employment type
- Experience
- Source: All, Jooble, CareerMatch

Clearly identify the job source.

Use a unified job normalization layer so the existing compatibility engine can rank both types of jobs.

Never fabricate jobs or application links.

# 8. Migrate Existing Local Data

The current CareerMatch application may use localStorage for saved jobs and application tracking.

Implement a safe migration strategy.

When an existing user creates an account:

- Detect existing local saved jobs and application data.
- Offer to import compatible data into their account.
- Avoid duplicate records.
- Preserve existing analyzer functionality.
- Move persistent user-specific data to MongoDB.
- Keep localStorage only for temporary preferences or suitable client-side caching.

Do not silently associate one browser's existing data with multiple accounts.

# 9. UI/UX Requirements

Maintain the existing CareerMatch design direction.

The platform should feel like one coherent product, with role-specific dashboards.

Use:

- Consistent typography.
- Consistent spacing.
- Reusable navigation.
- Distinct but related dashboards.
- Responsive layouts.
- Professional data tables.
- Clear status indicators.
- Functional forms.
- Thoughtful loading and empty states.

Do not turn every section into a bordered card.

Avoid generic AI dashboard designs, excessive gradients, glow effects, decorative icons, and unnecessary animations.

Make the interface visually polished without compromising usability.

# 10. Deployment and Environment Configuration

Prepare MongoDB Atlas integration for deployment.

Document:

1. How to create a MongoDB Atlas cluster.
2. How to configure database access.
3. How to configure network access securely.
4. How to create a database user with least necessary privileges.
5. How to configure `MONGODB_URI` locally.
6. How to configure `MONGODB_URI` in Vercel.
7. How to configure `JOOBLE_API_KEY`.
8. How to configure `SESSION_SECRET`.
9. How to create the first administrator securely.

Use environment variables for all secrets.

Do not hardcode database credentials or API keys.

Do not expose the MongoDB connection string to the frontend.

Ensure database connections are reused appropriately in serverless environments.

# 11. Testing Requirements

Add automated tests for:

**Authentication**

- Job seeker registration.
- Recruiter registration.
- Login and logout.
- Duplicate email rejection.
- Invalid credentials.
- Admin access restrictions.

**Authorization**

- Job seekers cannot access recruiter routes.
- Recruiters cannot access admin routes.
- Recruiters cannot edit other recruiters' jobs.
- Users cannot access another user's private profile.
- Suspended accounts cannot perform protected actions.

**Jobs**

- Recruiter job creation.
- Job editing and deletion.
- Admin moderation.
- Jooble normalization.
- Duplicate job prevention.
- Unified job search.

**User Data**

- Saved jobs.
- Application tracking.
- Résumé persistence.
- Dashboard data isolation.

**Security**

- Passwords are hashed.
- Secrets are not exposed in frontend bundles.
- Unauthorized API requests are rejected.
- Invalid input is handled safely.

Run the production build and all tests.

Do not claim browser testing or live deployment verification unless actually performed.

# 12. Implementation Strategy

Implement this in stages:

1. Inspect the existing application and create the architecture plan.
2. Configure MongoDB Atlas and Mongoose.
3. Implement authentication and session management.
4. Implement role-based authorization.
5. Implement job seeker profiles and personal data persistence.
6. Implement recruiter profiles and job management.
7. Unify Jooble and recruiter-created jobs.
8. Implement the admin dashboard and moderation.
9. Migrate existing localStorage data safely.
10. Update navigation and role-specific interfaces.
11. Add tests and deployment documentation.
12. Run a full regression audit.

Do not attempt a massive rewrite in one step.

After each stage, verify that existing functionality remains intact.

# Final Objective

CareerMatch should become a complete multi-role career platform.

- Job seekers manage their careers and discover opportunities.
- Recruiters publish jobs and manage applicants.
- Admins monitor and manage the entire platform.
- MongoDB Atlas stores and isolates persistent user and platform data.
- Jooble supplies external job opportunities.
- Recruiter-created jobs exist alongside external listings.

The result must be secure, scalable, maintainable, and ready for future expansion.

Prioritize correct architecture, data ownership, security, and functional implementation over simply creating attractive dashboard screens.

## Backend Architecture — FastAPI (Mandatory)

Use **Python FastAPI as the primary backend framework** for CareerMatch.

Do not use Express.js or Node.js as the primary backend.

### Required architecture

- Frontend: Existing React + Vite application.
- Backend: Python FastAPI.
- Database: MongoDB Atlas.
- ODM / Database integration: Beanie or PyMongo Async.
- Authentication: Secure session-based or JWT authentication with HTTP-only cookies.
- Password hashing: Argon2id or bcrypt.
- API documentation: FastAPI Swagger UI and OpenAPI.
- External job integration: Existing Jooble API.
- Deployment: Vercel-compatible frontend with a separately deployed FastAPI backend if required.

### Backend responsibilities

FastAPI must handle:

- User registration and login.
- Logout and session management.
- Role-based authorization.
- Job seeker profiles.
- Recruiter profiles.
- Admin management.
- Résumé storage and processing.
- Jooble API requests.
- Recruiter job creation and management.
- Unified job discovery.
- Compatibility scoring.
- Saved jobs.
- Application tracking.
- Notifications.
- Admin moderation and audit logs.

### API organization

Use modular FastAPI routers:

- `/api/auth`
- `/api/users`
- `/api/recruiters`
- `/api/jobs`
- `/api/applications`
- `/api/saved-jobs`
- `/api/resumes`
- `/api/admin`
- `/api/notifications`

Organize the backend into maintainable modules for configuration, database connections, models, schemas, services, dependencies, middleware, and routers.

### MongoDB Atlas

Connect FastAPI directly to MongoDB Atlas using secure environment variables.

Use asynchronous database operations where practical.

Implement:

- Reusable database connections.
- Pydantic request and response schemas.
- Database validation.
- Proper indexes.
- Pagination.
- Error handling.
- Ownership checks.
- Role-based permissions.

### Frontend integration

React must communicate with FastAPI through HTTP API requests.

Use a centralized API client and configure the backend base URL through environment variables.

For example:

`VITE_API_BASE_URL=https://your-backend-domain.com`

Never place MongoDB credentials, Jooble API keys, or backend secrets in Vite environment variables exposed to the browser.

Use secure CORS configuration and HTTP-only cookies where applicable.

### Deployment

Deploy the React/Vite frontend and FastAPI backend using an architecture compatible with their respective hosting platforms.

Do not assume FastAPI can run as a standard static Vite application on Vercel.

Document backend deployment, MongoDB Atlas connectivity, environment variables, CORS, and authentication cookie configuration.

**Mandatory:** The final application must use React + FastAPI + MongoDB Atlas. Preserve the existing CareerMatch features and Jooble integration while migrating or adapting backend functionality to this architecture.

[6:01 PM, 12/17/2026] Abdul Basit: 3. Copy and save database user credentials
Username
abdulbasitgr4_db_user

Password
mYjcTrBPsgGzaieN

Download .env file (Optional)
[6:02 PM, 12/17/2026] Abdul Basit: mongodb+srv://abdulbasitgr4_db_user:<db_password>@cluster0.em23vrg.mongodb.net/
