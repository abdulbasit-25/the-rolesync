# The RoleSync: Setup and Use Guide

This guide is based only on the files in this repository. It does not assume
that a hosting account, MongoDB cluster, Jooble key or deployment URL already
exists.

## 1. What the project is

The RoleSync is a React + Vite career-analysis application. It can extract
career-profile information from résumé text, compare a résumé with a job
description in a browser Web Worker, discover jobs, and show saved-job/application
information.

It also contains a separate Python FastAPI backend for authentication, MongoDB
Atlas data, recruiter job publishing, applicant access and admin operations.
The repository currently has both a FastAPI API client and a separate Node/Vite
Jooble integration.

Source basis: `README.md`, `main.jsx`, `api.js`, `backend/main.py`,
`backend/requirements.txt`, `vite.config.js`.

## 2. What to install first

### Required tools and versions

| Tool | Required version from the repository | Download |
|---|---|---|
| Node.js | `22.12+` is stated in `README.md` | <https://nodejs.org/> |
| npm | No separate version is stated | Included with Node.js |
| Git | No version is stated | <https://git-scm.com/downloads> |
| Python | No exact version is stated in project configuration | <https://www.python.org/downloads/> |

The repository does not contain a `.python-version`, `runtime.txt`,
`Dockerfile` or other file that declares a required Python version. Use
`python --version` to see the installed version. Do not assume that an exact
Python version is supported by the project.

Check the installed tools:

```powershell
node --version
npm --version
git --version
python --version
```

On Windows, `python` may be available as `py`. If `python --version` does not
work, test:

```powershell
py --version
```

Use `py` in place of `python` in the commands below when that is the command
that works.

### macOS/Linux check

```bash
node --version
npm --version
git --version
python3 --version
```

On macOS/Linux, use `python3` instead of `python` where needed.

## 3. Clone the repository and choose the working folder

The repository URL is in `.git/config`.

Windows PowerShell:

```powershell
git clone https://github.com/abdulbasit-25/the-rolesync.git
cd .\the-rolesync
```

macOS/Linux:

```bash
git clone https://github.com/abdulbasit-25/the-rolesync.git
cd the-rolesync
```

Run all commands in this guide from the repository root, which is the folder
containing `package.json`, `README.md`, `backend/`, `api.js`, and
`vite.config.js`.

Confirm the folder:

```powershell
Get-ChildItem
```

macOS/Linux:

```bash
ls
```

Source basis: `.git/config`, `README.md`, `package.json`.

## 4. Short map of the project

| Path | What it contains |
|---|---|
| `main.jsx` | React entry point, tab navigation, résumé input/upload, worker analysis and local history/state |
| `pages.jsx` | Home and Dashboard views |
| `discover.jsx` | Job discovery, filters, compatibility display and saved-job UI |
| `platform.jsx` | Login/register, account dashboards and recruiter job tools |
| `api.js` | Frontend API client; reads `VITE_API_BASE_URL` |
| `career.js` | Skill dictionary and career-profile extraction |
| `ranking.js` | Job compatibility formula |
| `model.js` | Browser-side Siamese model inference |
| `worker.js` | Web Worker that loads model assets and runs inference |
| `saved-jobs.js` | Browser `localStorage` saved-job store |
| `server/jooble.js` | Node Jooble client with timeout/cache/normalization |
| `api/jobs.js` | Vercel-style Node serverless Jooble endpoint |
| `vite.config.js` | Vite local middleware for the Node Jooble endpoint |
| `backend/` | FastAPI application and MongoDB integration |
| `backend/routers/` | Auth, users, jobs, recruiters, personal data, resumes and admin endpoints |
| `backend/tests/` | Python tests |
| `test/` | Node tests |
| `public/` | Browser model assets and favicon |
| `backend/requirements.txt` | Pinned Python dependencies |
| `.env.example` | Placeholder environment values |

Source basis: repository file names and imports in `main.jsx`, `pages.jsx`,
`discover.jsx`, `platform.jsx`, `backend/main.py`, `vite.config.js`.

## 5. Create `.env`

Copy the example file.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Never commit `.env`. `.gitignore` excludes `.env`, `.env.*`, and secret-bearing
environment files, while allowing `.env.example`.

Open `.env` and replace placeholders. The following table lists every
environment variable read by the code:

| Variable | Used for | Required? | Placeholder |
|---|---|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string used by Motor/PyMongo | Yes, for database operations | `mongodb+srv://<username>:<password>@<cluster-host>/<database>?retryWrites=true&w=majority` |
| `MONGODB_DATABASE` | Database name selected by FastAPI | No; code defaults to `careermatch` | `rolesync-dashboard-testing` |
| `SESSION_SECRET` | Signs/validates JWT session tokens | Yes, for registration/login | `replace_with_a_long_random_secret` |
| `JOOBLE_API_KEY` | Server-side Jooble API key | Yes, for Jooble job search | `your_jooble_api_key_here` |
| `ADMIN_EMAIL` | Email used by the controlled admin seed script | Yes, for admin seeding | `admin@example.com` |
| `ADMIN_PASSWORD` | Password used by the controlled admin seed script; at least 12 characters | Yes, for admin seeding | `replace_with_a_12_character_admin_password` |
| `VITE_API_BASE_URL` | Frontend URL for the FastAPI server | Required for the current local setup | `http://localhost:8000` |
| `FRONTEND_ORIGIN` | Exact frontend origin allowed by FastAPI CORS | No; code defaults to `http://localhost:5173` | `http://localhost:5173` |
| `COOKIE_SECURE` | Adds `Secure` to the session cookie when `true` | No; code defaults to `false` | `false` |
| `SESSION_DAYS` | JWT/cookie lifetime in days | No; code defaults to `7` | `7` |

### MongoDB Atlas connection string

The repository does not contain Atlas account credentials or a database
creation script. You must create the Atlas resources yourself.

1. Create or sign in to a MongoDB Atlas account:
   <https://www.mongodb.com/atlas>
2. Create a project and cluster.
3. In **Database Access**, create a database user and password.
4. In **Network Access**, add the IP address from which the backend runs.
   - For local development, add your current computer's IP.
   - The repository does not specify a production IP allowlist. Exact
     deployment-provider IPs are not found in the code.
5. In the cluster, choose **Connect → Drivers** and select the Python/PyMongo
   driver.
6. Copy the `mongodb+srv://...` connection string.
7. Replace the username, password and database name in your local copy.

The backend selects the database using `MONGODB_DATABASE`; `careermatch` is
the code default. The V5.2 testing environment sets
`MONGODB_DATABASE=rolesync-dashboard-testing`. Keep `MONGODB_DATABASE` and
the database name in the URI consistent for clarity.

Do not paste a real password or connection string into this guide or into
source files. If a password contains URI-reserved characters, percent-encode
it before putting it in the URI; the code does not encode passwords.

Official Atlas documentation:

- <https://www.mongodb.com/docs/atlas/getting-started/>
- <https://www.mongodb.com/docs/atlas/security/ip-access-list/>
- <https://www.mongodb.com/docs/atlas/tutorial/create-users/>

### Jooble API key

The code calls:

```text
https://pk.jooble.org/api/{JOOBLE_API_KEY}
```

with JSON containing `keywords` and `location`.

The repository does not document the exact Jooble account/key acquisition
screen. Use Jooble's API/account area to obtain an API key, then place only that
key in `JOOBLE_API_KEY`. Do not put it in a `VITE_*` variable or frontend source.

Jooble API page:

- <https://jooble.org/api>

### Important local API-routing fact

The current frontend does **not** use a Vite proxy. `api.js` reads
`VITE_API_BASE_URL` and sends requests to:

```text
${VITE_API_BASE_URL}/api/...
```

For local development, keep:

```text
VITE_API_BASE_URL=http://localhost:8000
FRONTEND_ORIGIN=http://localhost:5173
```

If `VITE_API_BASE_URL` is missing, the frontend sends API requests to the Vite
origin. Login will fail because Vite has no authentication middleware. Job
search also will not reach the FastAPI `/api/jobs/search` endpoint.

`vite.config.js` contains a separate Node middleware for POST `/api/jobs`, but
the current `api.js` uses `/api/jobs/search` and FastAPI. This middleware is
not a proxy for the FastAPI authentication or job routers.

Source basis: `.env.example`, `backend/config.py`, `backend/seed_admin.py`,
`api.js`, `vite.config.js`, `backend/main.py`.

## 6. Back-end setup

Run these commands from the repository root.

### Windows PowerShell

Create a virtual environment:

```powershell
python -m venv .venv
```

If `python` is not available but `py` works:

```powershell
py -3 -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, use Command Prompt instead:

```powershell
cmd /d /c ".venv\Scripts\activate.bat"
```

Install pinned requirements:

```powershell
python -m pip install -r backend\requirements.txt
```

Start FastAPI:

```powershell
python -m uvicorn backend.main:app --env-file .env --reload
```

### macOS/Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --env-file .env --reload
```

FastAPI listens on `http://127.0.0.1:8000` by default.

The backend's lifespan starts MongoDB connection/index setup in the
background. `/api/health` performs a MongoDB ping and returns 503 if the
database is unavailable.

Source basis: `backend/requirements.txt`, `backend/main.py`,
`backend/database.py`, `README.md`.

## 7. Front-end setup

Open a second terminal, change to the repository root, and run:

Windows PowerShell:

```powershell
npm ci
npm run dev
```

macOS/Linux:

```bash
npm ci
npm run dev
```

Vite prints the frontend URL. The repository's local configuration expects:

```text
http://localhost:5173
```

Keep the backend running in the first terminal.

The frontend reads `VITE_API_BASE_URL` at Vite startup. If you change `.env`,
stop and restart `npm run dev`.

Source basis: `package.json`, `README.md`, `api.js`, `vite.config.js`,
`.env.example`.

## 8. Create the first admin account

The public registration form supports only `job_seeker` and `recruiter`.
The backend registration schema also rejects `admin`.

Set these values in `.env`:

```text
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_12_character_admin_password
```

`ADMIN_PASSWORD` must be at least 12 characters. The seed script:

- loads `.env`;
- connects to MongoDB;
- creates an admin document only if that email does not already exist;
- hashes the password with bcrypt;
- does not update an existing user's password.

Run the seed in a third terminal, or stop the backend and run it in the
backend terminal:

Windows PowerShell:

```powershell
.\.venv\Scripts\python.exe -m backend.seed_admin
```

macOS/Linux:

```bash
.venv/bin/python -m backend.seed_admin
```

The script prints either `Admin ready.` or `Admin already exists.` It does not
print the password or connection string.

Source basis: `backend/seed_admin.py`, `backend/routers/auth.py`,
`backend/schemas.py`, `platform.jsx`.

## 9. Check that it works

With FastAPI and Vite running:

| URL | What to check |
|---|---|
| `http://localhost:5173` | Frontend loads |
| `http://127.0.0.1:8000/api/health` | JSON response with `status: ok` and database connected |
| `http://127.0.0.1:8000/docs` | FastAPI Swagger UI |
| `http://127.0.0.1:8000/openapi.json` | OpenAPI JSON |

Quick page checks:

1. **Home**: page loads and the analyzer/sample actions are visible.
2. **Analyzer**:
   - paste résumé text;
   - paste a job description;
   - run analysis;
   - confirm a Strong/Weak result and matched/missing skills.
3. **Discover Jobs**:
   - enter a keyword;
   - confirm the request reaches FastAPI;
   - confirm Jooble results appear if `JOOBLE_API_KEY` is valid;
   - confirm recruiter jobs appear if MongoDB contains published recruiter jobs.
4. **Dashboard**:
   - confirm local report history and saved-job UI appear.
5. **Account**:
   - register a job-seeker or recruiter;
   - log out and log back in;
   - confirm the session persists after a reload.

The current Account page is role-aware, but the job-seeker dashboard is a static
message. MongoDB saved-job, application and resume endpoints exist in FastAPI,
but the current frontend does not call those endpoints.

Source basis: `main.jsx`, `platform.jsx`, `discover.jsx`, `pages.jsx`,
`backend/main.py`, `backend/routers/auth.py`, `backend/routers/data.py`,
`backend/routers/resumes.py`.

## 10. Run tests and the production build

### Node tests

From the repository root:

```powershell
npm test
```

This runs `node --test test/*.test.js`.

### Python tests

Activate `.venv`, then:

```powershell
python -m pytest backend\tests -q
```

macOS/Linux:

```bash
python -m pytest backend/tests -q
```

### Python compile check

Windows PowerShell:

```powershell
python -m compileall -q .\backend
```

macOS/Linux:

```bash
python -m compileall -q ./backend
```

### Frontend production build

```powershell
npm run build
```

The build output is `dist/`.

Source basis: `package.json`, `backend/tests/`, `test/`, `README.md`.

## 11. Deploy

The repository does not contain a deployed URL, `vercel.json`, Dockerfile,
Procfile, CI workflow or exact FastAPI hosting configuration.

### Frontend

The README says to import the project into Vercel and run:

```text
npm run build
```

The generated output is `dist`.

Set the frontend environment variable to the deployed FastAPI origin:

```text
VITE_API_BASE_URL=https://<deployed-fastapi-origin>
```

This value is a URL, not a secret.

### FastAPI

The repository says FastAPI must be deployed separately. It does not specify a
provider or exact server command beyond the local Uvicorn command.

For a separate deployment, configure server-side values:

```text
MONGODB_URI=<atlas connection string>
MONGODB_DATABASE=rolesync-dashboard-testing
SESSION_SECRET=<long random secret>
JOOBLE_API_KEY=<Jooble key>
FRONTEND_ORIGIN=https://<deployed-frontend-origin>
COOKIE_SECURE=true
SESSION_DAYS=7
```

Set `FRONTEND_ORIGIN` to the exact frontend origin because FastAPI allows only
that origin in CORS.

For HTTPS, `COOKIE_SECURE=true`. The repository does not define cookie-domain
or cross-subdomain behavior.

### Node/Vercel Jooble endpoint

`api/jobs.js` is a Vercel-style serverless handler for POST `/api/jobs`, and
`README.md` says to set `JOOBLE_API_KEY` in Vercel.

However, the current `api.js` sends account requests and job search requests to
`VITE_API_BASE_URL`, using FastAPI paths. It does not use `api/jobs.js` for
login or `/api/jobs/search`. A frontend-only Vercel deployment therefore does
not provide the full FastAPI account system.

Source basis: `README.md`, `api/jobs.js`, `api.js`, `backend/main.py`,
`backend/config.py`, `.env.example`.

## 12. Common errors and fixes

### `python` or `python3` is not found

- Install Python from <https://www.python.org/downloads/>.
- The repository does not declare an exact Python version.
- On Windows, try `py --version`.

### `node` or `npm` is not found

- Install Node.js 22.12 or newer from <https://nodejs.org/>.
- Reopen the terminal after installation.

### `MONGODB_URI is required`

- Confirm `.env` exists in the repository root.
- Confirm `MONGODB_URI` is not blank.
- Start Uvicorn with `--env-file .env`.

### Health endpoint returns 503

- Check the MongoDB Atlas URI and database user.
- Check Atlas Network Access for the current IP.
- Confirm the Atlas cluster is running.
- Confirm the database user has access.

### Login or account requests fail

- Confirm FastAPI is running on port 8000.
- Confirm `.env` contains:

  ```text
  VITE_API_BASE_URL=http://localhost:8000
  FRONTEND_ORIGIN=http://localhost:5173
  ```

- Restart Vite after changing `VITE_API_BASE_URL`.
- Open the frontend at `http://localhost:5173`, not a different host/port.
- Confirm `FRONTEND_ORIGIN` exactly matches the frontend origin.

### `Unable to reach the API server`

- The backend is not running.
- The backend URL is wrong.
- A firewall or network policy blocks port 8000.

### Job search returns 503

- `JOOBLE_API_KEY` is missing or blank.
- Add the key to `.env` and restart FastAPI.

### Job search returns 502

- Jooble is unavailable, rejected the key, or returned invalid data.
- Check the key and external service availability.

### CORS error in the browser

- `FRONTEND_ORIGIN` must equal the exact frontend origin.
- Local example:

  ```text
  http://localhost:5173
  ```

- Do not include a trailing path.

### Session cookie is not persisted

- Use `http://localhost:5173` and `http://localhost:8000` consistently.
- Keep `COOKIE_SECURE=false` for local HTTP.
- Set `COOKIE_SECURE=true` only for HTTPS deployment.
- Confirm the browser accepts cookies and that CORS credentials are enabled.

### `Admin ready` is not printed

- Confirm `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set.
- Confirm `ADMIN_PASSWORD` is at least 12 characters.
- Run the seed from the repository root with the virtual environment.
- If the email already exists, the script prints `Admin already exists.` and
  does not replace its password.

### `422 Unprocessable Entity`

- One or more input fields failed Pydantic validation.
- Check required fields, email format, password confirmation, URL format,
  status values and allowed enum values.

### `401 Unauthorized`

- The session cookie is missing or invalid.
- Log in again.

### `403 Forbidden`

- The authenticated role cannot use that endpoint.
- The account is suspended.
- Public registration cannot create an admin.

### `429 Too Many Requests`

- Authentication endpoints are limited to 10 requests per 60 seconds per client
  IP by the in-memory rate limiter.
- Wait and retry.

### `npm ci` fails

- Confirm Node.js 22.12 or newer.
- Delete only the local `node_modules` folder if a previous install is damaged,
  then run `npm ci` again.

### Virtual environment activation is blocked

- In PowerShell, use Command Prompt activation:

  ```powershell
  cmd /d /c ".venv\Scripts\activate.bat"
  ```

- Alternatively, run `.venv\Scripts\python.exe` directly without activation.

Source basis: `backend/config.py`, `backend/dependencies.py`,
`backend/rate_limit.py`, `backend/routers/auth.py`,
`backend/routers/jobs.py`, `api.js`, `.env.example`, `README.md`.
