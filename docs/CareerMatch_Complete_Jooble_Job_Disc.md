# CareerMatch — Complete Jooble Job Discovery Integration & Security Implementation

Act as a senior full-stack engineer and AI product architect. Your task is to upgrade the existing CareerMatch application into a functional AI-powered career intelligence platform with real job discovery using the Jooble REST API.

This is an enhancement to the existing project, NOT a rebuild.

## 1. Inspect the existing project first

Before modifying anything:

- Inspect the complete project structure.
- Read `api.txt` and understand the actual Jooble REST API documentation, authentication requirements, endpoints, request format, and response structure.
- Inspect the existing React/Vite application, model, workers, résumé extraction, dashboard, state management, and deployment configuration.
- Identify reusable functionality.
- Understand how the current application works before making changes.

Do not invent API endpoints or assume undocumented parameters.

## 2. CRITICAL: API key security migration

Handle this before implementing the API integration.

The `api.txt` file may contain the actual Jooble API key.

Perform the following security migration:

1. Read the actual API key from `api.txt`.
2. Create or update the root `.env` file.
3. Store the API key using the environment variable:

   `JOOBLE_API_KEY=your_actual_key`

4. Never hardcode the API key in React components, frontend JavaScript, API request URLs exposed to browsers, or client-side configuration.
5. Add `.env` to `.gitignore`.
6. Also ignore `.env.local`, `.env.*.local`, and other relevant secret-bearing environment files.
7. Ensure `.env.example` exists with a placeholder:

   `JOOBLE_API_KEY=your_jooble_api_key_here`

8. Check whether `api.txt` contains credentials. If it does, ensure it is excluded from Git using `.gitignore`.
9. Do not delete `api.txt` until its contents have been safely migrated and verified.
10. Never print or expose the actual API key in terminal output, logs, reports, or source files.
11. Check Git tracking status to ensure neither `.env` nor `api.txt` is accidentally committed.
12. If either file is already tracked by Git, remove it from Git tracking using an appropriate cached removal while preserving the local file.
13. If the actual API key was previously committed or exposed, clearly report that it should be rotated through Jooble. Removing it from the latest commit does not erase Git history.

### Vercel configuration

Prepare the application for deployment on Vercel.

- Document `JOOBLE_API_KEY` as a required server-side environment variable.
- Explain how to add it in Vercel Project Settings → Environment Variables.
- Configure it for Production, Preview, and Development as appropriate.
- Never include the actual secret in deployment documentation.
- Verify that frontend bundles do not contain the API key.

Do not attempt to access my Vercel account or invent deployment credentials. Prepare the project and provide exact manual configuration instructions if deployment access is unavailable.

## 3. Implement secure Jooble integration

Use the real Jooble API documented in `api.txt`.

Create a dedicated server-side job-search service.

Requirements:

- Secure API authentication.
- Search by keywords and job titles.
- Location-based search.
- Support remote searches where available.
- Pagination if supported.
- Response normalization.
- Duplicate detection.
- Sensible request timeouts.
- Rate-limit handling.
- Error handling.
- Search-result caching where appropriate.

Keep API credentials exclusively on the server.

The current application uses React/Vite. Introduce the smallest practical backend or Vercel serverless functions necessary to support secure API requests.

Do not make direct authenticated Jooble requests from the browser.

## 4. Build a structured career profile

Extract from the existing résumé:

- Technical skills.
- Programming languages.
- Frameworks.
- Education.
- Work experience.
- Internships.
- Projects.
- Certifications.
- Experience level.
- Potential job titles.

Distinguish between explicitly listed skills and skills demonstrated through actual work or projects.

Never fabricate qualifications.

Keep the extracted profile reusable across job searches.

## 5. Implement intelligent job recommendations

Automatically generate relevant job searches using the candidate's career profile.

For example, a profile containing React, JavaScript, TypeScript, Node.js and frontend projects could search for:

- Junior Frontend Developer.
- React Developer.
- JavaScript Developer.
- Frontend Engineer.
- Junior Full Stack Developer.

Retrieve actual listings and rank them using a dedicated matching engine.

Initial scoring weights:

| Factor                            | Weight |
| --------------------------------- | -----: |
| Technical skills                  |    35% |
| Experience compatibility          |    25% |
| Semantic similarity               |    20% |
| Education compatibility           |    10% |
| Projects and practical experience |    10% |

Make weights configurable.

For each job, calculate:

- Compatibility score.
- Matched skills.
- Missing skills.
- Experience compatibility.
- Education compatibility.
- Recommendation explanation.
- Eligibility concerns.

Do not use the existing Strong/Weak prediction as the sole job-ranking mechanism.

Do not describe compatibility scores as hiring probabilities.

## 6. Create Discover Jobs

Add a dedicated navigation item called **Discover Jobs**.

Build a complete interface with:

### Search filters

- Country.
- City.
- Remote / Hybrid / On-site.
- Job category.
- Experience level.
- Employment type.

### Job cards

Each card should show:

- Job title.
- Company.
- Location.
- Posting date when available.
- Salary when available.
- Employment type when available.
- Compatibility score.
- Matched skills.
- Missing skills.
- Why this job is recommended.
- Original source.
- Apply Now link.
- Save Job button.

### Sorting

- Best Match.
- Most Recent.
- Job Title.

### Filtering

- All Jobs.
- Strong Matches.
- Good Matches.
- Entry Level.
- Internships.
- Remote.

Never fabricate missing job details or display example listings as real vacancies.

## 7. Recommendation explanations

Each job should explain:

**Why you're a match:** Identify actual overlapping skills and experience.

**What you're missing:** Show relevant requirements not found in the résumé.

**How to improve:** Suggest practical learning goals or projects that address those gaps.

Keep explanations grounded in the actual résumé and job description.

## 8. Saved jobs and application tracking

Allow users to:

- Save and unsave opportunities.
- View saved jobs.
- Open original application links.
- Track application status.

Statuses:

- Saved.
- Planning to Apply.
- Applied.
- Interview.
- Rejected.
- Offer.

Use localStorage initially if authentication and database infrastructure do not exist. Make the implementation modular for future database migration.

## 9. Dashboard improvements

Preserve all existing dashboard features.

Add:

- Jobs discovered.
- Strong matches.
- Saved jobs.
- Applications tracked.
- Top matching career categories.
- Frequently missing skills.

Only display real calculated information. No fake analytics.

## 10. UI/UX

Preserve the existing CareerMatch visual identity.

Build a polished, professional SaaS experience.

Requirements:

- Responsive layouts.
- Consistent typography.
- Clean job cards.
- Loading states and skeletons.
- Empty states.
- Useful API error messages.
- Retry functionality.
- Mobile compatibility.

Avoid excessive gradients, glowing effects, unnecessary decorations, generic AI-looking UI, and clutter.

## 11. Reliability and testing

Test:

1. Existing résumé upload.
2. PDF text extraction.
3. Existing manual résumé/job-description analyzer.
4. Jooble API connectivity.
5. Real job listing retrieval.
6. Job ranking.
7. Compatibility scoring.
8. Matched and missing skills.
9. Search filters.
10. Saved jobs persistence.
11. Dashboard compatibility.
12. API error handling.
13. Production build.
14. API key security.
15. Frontend bundle for accidental secrets.

Add automated tests for the API service, response normalization, ranking engine, and saved jobs.

Do not claim browser-level verification unless actual browser testing has been performed.

## 12. Deployment and documentation

Update:

- `.gitignore`
- `.env.example`
- API integration documentation.
- Vercel deployment instructions.
- README where necessary.

Ensure the project can be deployed with the Jooble API key configured as a Vercel server-side environment variable.

Preserve existing functionality and model assets.

## 13. Execution requirements

Work incrementally:

1. Inspect existing project and `api.txt`.
2. Securely migrate credentials.
3. Implement server-side Jooble integration.
4. Implement career profile extraction.
5. Implement job-ranking engine.
6. Build Discover Jobs.
7. Implement saved jobs and dashboard integration.
8. Add automated tests.
9. Run production build.
10. Verify security and deployment readiness.

Do not stop at a UI mockup. Implement actual functionality.

Do not unnecessarily replace existing dependencies or rewrite working components.

If something cannot be implemented because documentation, API access, or credentials are insufficient, explain the exact blocker rather than pretending it works.

## 14. Final report

After implementation, provide:

- Features implemented.
- Files created and modified.
- Security changes performed.
- Confirmation that secrets are excluded from Git.
- Whether `api.txt` is safely excluded.
- Environment variables required.
- Vercel configuration instructions.
- Automated test results.
- Production build results.
- Remaining limitations.

**Final vision:**
CareerMatch should evolve from a résumé comparison tool into an intelligent career platform that discovers real opportunities, explains candidate compatibility, identifies missing skills, and helps users become better candidates.

Build the complete feature while preserving the existing application.
