# Jooble Integration

## Request contract

The RoleSync sends this request from the browser:

```text
POST /api/jobs
Content-Type: application/json

{"keywords":"React developer","location":"Remote"}
```

The server-side function in `api/jobs.js` reads `JOOBLE_API_KEY` and calls:

```text
POST https://pk.jooble.org/api/{JOOBLE_API_KEY}
Content-Type: application/json

{"keywords":"React developer","location":"Remote"}
```

The supplied `Api.txt` documents only `keywords` and `location`. No unsupported request parameters are sent.

## Response handling

The service accepts common Jooble response containers (`jobs`, `results`, `data`) and normalizes title, company, location, date, salary, employment type, description, and source URL. Duplicate listings are removed.

## Error handling

- `400`: missing keywords.
- `429`: Jooble rate limit reached.
- `502`: Jooble could not be reached.
- `503`: server key is missing.
- `504`: request timed out.

The UI displays a useful error and provides retry.

## Caching and limits

Successful searches are cached for five minutes in the server process. Vercel serverless instances may have separate caches.

The supplied Jooble account has a 100-request-per-day limit. The RoleSync profile search makes up to three requests per profile search, and successful responses are cached.

## Local development

Create `.env` from `.env.example`:

```text
JOOBLE_API_KEY=your_jooble_api_key_here
```

`vite.config.js` adds local middleware for `/api/jobs`. It loads the key only in the Vite Node process.

## Vercel

Add `JOOBLE_API_KEY` in Project Settings → Environment Variables for Production, Preview, and Development. Redeploy after changing it.

Do not use a `VITE_` prefix. The key must remain server-only.
