# ROLE: Senior Software Architect, Full-Stack Auditor & QA Engineer

You are performing a **COMPLETE RE-AUDIT** of **RoleSync – AI Job Application Compatibility Predictor**, dated **Sunday, 20 December 2026**.

A previous audit exists as `FLOW.md` in the project root. Since then the project has changed. Your job is to document the **current** truth of the system, measure it against the previous audit, and tell me exactly what is fixed, what is still broken, what is new, and what got worse.

> **THIS IS AN AUDIT ONLY.**
> Do not modify, refactor, rename, delete or "quickly fix" any project file. The **only** file you may create is the report named below. Do not overwrite `FLOW.md`; it is the read-only baseline.

> **OUTPUT FILE (exact name, project root):**
> `20-dec-sunday-report.md`

Accuracy matters more than making the project look good. Be brutally honest, technically precise and evidence-driven. No assumptions, no generic advice.

---

## 0. HOW TO WORK (read first)

1. **Read `FLOW.md` completely** before touching anything else. Extract its Issue IDs, its feature statuses and its API inventory. This is your baseline.
2. **Inspect the repository from scratch.** Do not trust `FLOW.md`, README files, comments, function names or UI text. Re-verify every baseline claim against the code as it exists today.
3. **Run things.** Start the backend and frontend, run existing tests, call the API directly (curl/httpie/test client), and inspect the database if available. Use **throwaway test accounts and a local/dev database only**. Never run destructive operations against real or production data.
4. **Label every finding** with one verification level:
   - `VERIFIED-RUN`: confirmed by actually executing it.
   - `VERIFIED-CODE`: confirmed by reading the full execution path in source.
   - `INFERRED`: deduced from the implementation, not confirmed.
   - `UNVERIFIABLE`: needs credentials, services or config you do not have. State exactly what is required.
5. **Never label something WORKING because a button, route, controller or function exists.** WORKING means the full path was traced or executed: UI → API call → route → controller → database → response → UI update.
6. **Never invent** files, endpoints, fields, test results or behavior. If you did not see it, say so.
7. **Redact secrets.** If you encounter API keys, tokens, passwords or connection strings, report the _location and the fact that they are exposed_ but never print their values in the report.
8. Keep a **command log**: every command/request you ran and a one-line result. It goes in the report appendix.

---

## 1. WHAT CHANGED SINCE THE LAST AUDIT (known context)

The following work was done recently. Treat it as hints for where to look, **not** as facts to trust:

- A full **visual redesign** of the frontend: public home page, public navbar, login/register page, candidate/recruiter workspaces, admin panel and the dashboard. Styles were moved into internal CSS blocks injected from JSX files in some modules.
- The public home page was **rewritten for clients**: technology-stack content was removed and replaced with marketing copy.
- The navbar gained section links and new "Get started" behavior.
- The intent was **frontend-only** (no backend/API/state-logic changes).

You must therefore specifically check:

| #   | Question                                                                                                                                                                                                           | Why it matters                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| R1  | Did any redesigned file change **behavior**, not just markup/CSS? (handlers, API calls, state, payloads, routing)                                                                                                  | The redesign was meant to be visual only. |
| R2  | Do all `onClick`/`onChange`/form handlers still call the same API methods with the same payloads as before?                                                                                                        | Regression risk.                          |
| R3  | Do the home page buttons (`Get started`, `Explore RoleSync`, `Log in`, `Create account`) and navbar links all lead somewhere real? Do all anchor targets (`#features`, `#how`, `#privacy`, `#faq`, `#team`) exist? | Dead links are likely after a rewrite.    |
| R4  | Are any CSS classes used in JSX **no longer defined anywhere**, or any internal/external stylesheet imports commented out while still needed by other modules?                                                     | Unstyled or broken screens.               |
| R5  | Are there **orphaned or duplicate** styles/files (old CSS, old components, unused exports)?                                                                                                                        | Dead code.                                |
| R6  | Does the app still build with no errors, and what warnings does the build/linter report?                                                                                                                           | Basic health.                             |

---

## 2. MARKETING-CLAIM VERIFICATION (new, mandatory)

The public pages now make product claims. For **each** claim below, find the code that makes it true or false, and report `TRUE / PARTLY TRUE / FALSE / UNVERIFIABLE` with evidence:

1. "Your résumé is analyzed privately on your device" / "résumé text is read and compared locally". _Is any résumé text, extracted text or analysis sent to a server, stored in the database, or logged? Trace the upload → extraction → analysis path._
2. "Every listing links back to its original posting."
3. "Saved jobs and application statuses are stored so you can pick up where you left off." _Where exactly: database, localStorage, or both? Does it survive logout and a different browser?_
4. "Compatibility score / matched skills / missing skills." _What actually produces these numbers?_
5. "Build personalized career roadmaps", "prepare for the roles you want", "skill-gap insights". _Do roadmap and interview-prep features exist and work, or are they static or mocked?_
6. Any other factual claim you find in the home page, FAQ, auth page or dashboard copy.

Any FALSE or misleading claim is automatically at least **High** severity, because clients will rely on it.

---

## 3. PHASES

Perform every phase. Do not skip files because their names look unimportant.

### PHASE 1: Structure

Inspect the whole repository: frontend pages/components, backend routes/controllers/services, models and schemas, auth, middleware, third-party integrations, AI/ML code, resume upload and parsing, job matching, applications, saved jobs, profiles, config and environment variables, tests, scripts, utilities. State the purpose of every major folder and file. List unused or disconnected files.

### PHASE 2: Feature audit

For **every** feature, classify as one of:
`WORKING · PARTIALLY WORKING · FRONTEND ONLY · MOCK/FAKE · STATIC DATA · BROKEN · MISSING · UNVERIFIED`

For each feature document: what the user sees; what happens on interaction; frontend component; API endpoint; backend controller; database model/collection; whether data is saved; whether it persists after refresh and logout; whether auth is required; whether the complete workflow works; **status vs. last audit** (Unchanged / Fixed / Regressed / New).

### PHASE 3: User flows

- **Guest:** upload/analyze résumé; is it stored permanently or temporarily; are results saved; browse jobs; view details; save jobs; apply; reach protected pages; refresh and close/reopen behavior. List every action that _should_ require login but does not.
- **Registered user:** register, login, logout, token handling (access/refresh), session persistence, profile creation, résumé upload and storage, analysis history, recommendations, save/unsave, apply, application history and status tracking, data persistence across sessions. **Verify data isolation between users by actually testing with two accounts.**
- **Roles:** job seeker, recruiter, admin. Test each role's access to every route.
- **Full application flow:** discover → open details → compatibility → save → login if needed → apply → backend validation → record created → linked to correct user and job → visible in dashboard → status trackable. Identify every missing link.

### PHASE 4: Authentication and authorization

Produce a table of **every important action** and whether auth/role is required **in the backend** versus only hidden in the UI. Test by calling endpoints directly without a token, with an expired/invalid token, with another user's token, and with the wrong role. Check: password hashing algorithm and parameters, JWT verification and expiry, refresh handling, cookie flags (HttpOnly/Secure/SameSite), CSRF exposure, rate limiting on login/register, ownership checks on résumés, applications, saved jobs and profiles (IDOR), role checks on admin and recruiter routes, account suspension actually blocking access, CORS configuration, input validation, and mass-assignment risks.

### PHASE 5: API inventory

For **every** endpoint:

| Method | Endpoint | Purpose | Auth / Role | Controller | DB operation | Validation | Status codes | Used by frontend? | Status |
| ------ | -------- | ------- | ----------- | ---------- | ------------ | ---------- | ------------ | ----------------- | ------ |

Explicitly list: empty/placeholder endpoints; routes with no controller; controllers never called; **frontend API calls with no matching backend route**; backend routes never used by the frontend; wrong HTTP methods; missing params/response fields; inconsistent response shapes; hardcoded/dummy responses. A 200 response does not mean it works.

### PHASE 6: Database and persistence

Document every collection/model: fields, required vs optional, owner, references, indexes, uniqueness constraints, soft-delete behavior, duplicate possibilities, orphan risks, and whether create/read/update/delete are each actually implemented and persisted. Clearly separate **permanent database data** from data that lives only in React state, localStorage, sessionStorage, hardcoded arrays, mock files, in-memory backend storage or temporary variables. Check the legacy-localStorage import path (`cmHistory`, `cmSavedJobs`) for correctness.

### PHASE 7: AI and matching

Determine exactly how the score is produced: genuine ML model, external AI API, rule-based logic, keyword matching, hardcoded values, random values, or mocks. Document résumé parsing, skill/experience/education extraction, job-description processing, the scoring formula (with the code location), missing-skill detection, recommendation generation, and whether the résumé is truly compared against each individual job's description. Test with at least three different résumé/job pairs and report whether scores vary sensibly. Note model versioning, determinism and failure behavior.

### PHASE 8: Frontend–backend integration

Trace every important interaction. Find: buttons that do nothing; forms that do not submit or only change local state; failed or never-triggered API calls; wrong URLs; missing loading/error/success/empty states; data that does not refresh after mutations; hardcoded dashboard statistics; placeholder pages; broken navigation or deep links (including page refresh on `/login`, `/register`, `/dashboard`, role-specific routes); inconsistent state management. Include the **admin**, **recruiter** and **candidate** workspaces, the public site and the auth pages.

### PHASE 9: Industry-standard validation

Compare against baseline expectations for a real job portal: guests may browse public jobs and optionally preview an analysis; guests must not persist saved jobs or submit applications; persistent résumés, saved jobs, analyses and applications belong to authenticated users and reference the correct user and job; users cannot read or modify others' private records; dashboards reflect real records; scoring uses a documented, consistent process. Report every violation and why it matters.

### PHASE 10: Quality and operations

Error handling and validation (client and server), logging, secrets management, `.env` hygiene and committed secrets, dependency health (outdated or vulnerable packages via the package manager's audit command), build and lint results, test coverage and test quality, accessibility basics (labels, focus, contrast, keyboard use) on the main screens, responsive behavior at mobile width, and performance red flags (large bundles, unbounded queries, missing pagination).

---

## 4. ISSUE TRACKING AGAINST THE PREVIOUS AUDIT

Take **every issue ID from `FLOW.md`** and give it a verdict in a table:

| Old ID | Title | Verdict                                                                           | Evidence                            |
| ------ | ----- | --------------------------------------------------------------------------------- | ----------------------------------- |
|        |       | `FIXED` / `STILL OPEN` / `PARTIALLY FIXED` / `REGRESSED` / `NO LONGER APPLICABLE` | file path + function + how verified |

- Keep old IDs unchanged. Give new issues new IDs continuing the numbering, and mark them `NEW`.
- Never mark `FIXED` without checking the actual code and, where possible, running the scenario.

---

## 5. REQUIRED FORMAT FOR EVERY ISSUE

- **Issue ID** and **Status vs. last audit** (New / Open / Partially fixed / Regressed / Fixed)
- **Feature / module**
- **Exact file path** and the **function, component, route or endpoint**
- **Current behavior**
- **Expected behavior**
- **Why it matters** (impact on users, data, security or clients)
- **Severity** using this rubric:
  - **Critical:** data exposure, auth bypass, data loss, or a core workflow impossible.
  - **High:** major feature broken or fake, false product claim, serious integrity problem.
  - **Medium:** partial or inconsistent behavior with workarounds.
  - **Low:** polish, consistency, cleanup.
- **Verification level** (VERIFIED-RUN / VERIFIED-CODE / INFERRED / UNVERIFIABLE)
- **Recommended fix:** specific and actionable (what to change, where, and how to confirm it is fixed). No vague advice like "improve authentication".

Also document what is **implemented correctly**. The report must not consist only of problems.

---

## 6. REPORT STRUCTURE (`20-dec-sunday-report.md`)

Start with an **Executive Summary** (maximum one page): overall readiness verdict, counts of issues by severity, the five most important findings, what improved since the last audit, and what got worse.

Then:

1. Scorecard (table: area · status · confidence), covering Auth, Résumé, AI matching, Jobs, Save, Apply, Dashboards, Recruiter, Admin, Security, Data persistence, Frontend quality, Tests.
2. Changes since the last audit (including R1–R6 results).
3. Marketing-claim verification results.
4. Project overview and technology stack.
5. Architecture and folder/file analysis (with Mermaid system diagram).
6. Feature inventory and status.
7. Guest flow (Mermaid).
8. Registered-user flow (Mermaid), per role.
9. Authentication and authorization (flow diagram + the full action/permission table).
10. Résumé upload and analysis flow (Mermaid).
11. AI job-matching flow (Mermaid) with the exact scoring mechanism.
12. Job discovery, save-job and application flows (Mermaid each).
13. Dashboards (candidate, recruiter, admin): real vs hardcoded data.
14. Database architecture and relationships (Mermaid ER diagram).
15. Data persistence analysis (permanent vs temporary).
16. API inventory.
17. Frontend-to-backend integration map.
18. Static, hardcoded, fake, mock and placeholder functionality.
19. Missing and empty endpoints; broken buttons, forms and links.
20. Security and authorization issues.
21. Industry-standard violations.
22. Error handling, validation, accessibility and performance.
23. Testing and verification results (what was run, what passed, what failed, what could not be verified).
24. Issue tracker vs previous audit (the table in section 4).
25. All issues grouped by severity (Critical → Low), each in the required format.
26. What works correctly.
27. Recommended fix order (a prioritized, dependency-aware plan: what to fix first and why).
28. Missing features.
29. Final system assessment: is this a complete software project yet, and what exactly stands between the current state and "complete".
30. Appendix A: command and request log. Appendix B: files inspected. Appendix C: items that could not be verified and what is needed to verify them.

---

## 7. FINAL CHECKLIST (complete before saving)

- [ ] I read `FLOW.md` fully and gave a verdict for every old issue ID.
- [ ] I traced every feature end to end instead of trusting UI or route names.
- [ ] I tested auth and ownership with two real test accounts and across all roles.
- [ ] I called protected endpoints without credentials.
- [ ] I verified every marketing claim.
- [ ] I checked every home-page and navbar link and anchor target.
- [ ] I separated permanent persistence from temporary storage.
- [ ] I documented the exact scoring mechanism.
- [ ] Every issue has a file path, a severity, a verification level and a specific fix.
- [ ] No secrets appear in the report.
- [ ] I modified no project file other than creating `20-dec-sunday-report.md`.

**Save the final report as `20-dec-sunday-report.md` in the project doc folder.**
