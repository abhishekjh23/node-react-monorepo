# node-react-monorepo

A production-shaped starting point for a TypeScript backend and React frontend in one pnpm
workspace. It is not a demo app with the interesting parts left out — the seams, error taxonomies,
request correlation and test strategy are the point, and two small example slices exist only to
show them working.

- **Backend** — Express 4, Prisma, Postgres, Zod, Vitest
- **Frontend** — React 18, Vite, TanStack Query, React Router, Tailwind v4
- **Shared** — one package holding the wire contract both sides compile against

```
packages/shared   types shared by both sides
backend           Express API
frontend          React SPA
```

## What you need before you start

1. **Docker + Docker Compose** — [install guide](https://docs.docker.com/get-docker/)
2. **Node.js 22+** and **pnpm 11+** — `corepack enable && corepack prepare pnpm@11.20.0 --activate`

No API keys, no accounts. The example upstream integration uses
[Open-Meteo](https://open-meteo.com), which is free and needs no key, so a fresh clone runs
end to end.

## Run it

```bash
pnpm run setup     # checks prerequisites, writes .env files, installs, builds images
docker compose up
```

| Service  | URL                   |
| -------- | --------------------- |
| Frontend | http://localhost:8080 |
| Backend  | http://localhost:3000 |

Or for local development against a containerised database:

```bash
pnpm install
docker compose up db -d
cd backend && pnpm prisma:migrate:dev && pnpm dev
cd frontend && pnpm dev          # http://localhost:5173
```

## Making it yours

```bash
pnpm rename acme     # @app/* → @acme/* across manifests, imports, Dockerfiles
```

Then delete what you do not need. The two example slices are self-contained:

| Remove                     | Files                                                                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| The notes CRUD example     | `backend/src/{routes,services,repositories}/notes*`, `frontend/src/{api,hooks}/notes*`, `frontend/src/components/Note*`, the `Note` model |
| The upstream proxy example | `backend/src/{routes,services}/weather*`, `frontend/src/{api,hooks}/weather*`, `WeatherPanel.tsx`                                         |

What is left is the architecture below.

## Before you deploy

Two deliberate development shortcuts. Both are fine locally and wrong in production.

**Authentication is a stub.** `backend/src/middleware/auth.ts` accepts any bearer token and trusts
it as the user id, so a caller can claim to be anyone. Pass a real verifier to
`createAuthMiddleware` — verify a JWT, look up a session, call an identity provider — and nothing
else changes, because every other layer only reads `req.userId`. Note what depends on it being
real: the response cache keys on `req.userId`, so a forged id reads another user's cached
responses, and the rate limiter buckets on it, so a caller can rotate tokens for fresh quota.

**The cache and rate limiter are in-process.** Both live in the Node process, so with N replicas the
effective rate limit is N× and cache hits are per-replica. A real deployment wants Redis behind
both.

## How it works

### Design decisions

**One shared package for the wire contract.** `packages/shared` holds the types crossing the
network. A change to a response shape becomes a type error on both sides rather than a runtime
surprise on one.

**Services return values, not exceptions.** Every service method returns a `ServiceResult<T>` — a
discriminated union of success data or an error with a status. Routes never branch on error types;
`sendResult` turns the union into a response in one place.

**Two error taxonomies, both translated at their boundary.** `RepositoryError` describes persistence
failures, `UpstreamError` describes transport failures. Each is produced by the layer that owns the
detail — Prisma codes in the repository, HTTP status semantics in the client — so nothing above
either boundary knows what a `P2002` or a `429` is.

**Errors are classified where the provider's semantics live.** Many APIs report a rejected key as a
400, the same status they use for genuinely malformed input. Classifying on status alone would
blame the caller for our own misconfiguration, so `FetchHttpClient` takes a per-provider
`classify` function that reads the body too. A misconfigured deployment is logged as
operator-actionable and still reported to the client as a plain 502 — our setup being broken is not
something a caller can act on.

**Ownership failures are 404, not 403.** A 403 confirms the id exists, which lets a caller
enumerate other users' records. The log line records the real reason.

### Backend architecture

```
routes/        HTTP: validate input, call a service, send the result
services/      business rules; return ServiceResult, never touch Express
repositories/  data access; return domain objects, throw RepositoryError
http/          the outbound seam and its error taxonomy
middleware/    cross-cutting: auth, CORS, cache, rate limit, correlation
container.ts   composition root — the only place real infrastructure is built
```

The dependency rule runs one way: routes know services, services know repositories and
`HttpClient`, and nothing knows Express except routes and middleware.

**Everything is injected.** `createDependencies()` builds real infrastructure; `createApp(deps)`
takes it as an argument. `src/test/app.ts` builds the same app with an in-memory repository and a
fake HTTP client, so `app.test.ts` exercises the entire stack — auth, validation, caching, rate
limiting, error mapping — with no database and no network.

**Requests carry a correlation id.** `requestContext` assigns one, echoes it in `x-request-id`, and
puts it in an `AsyncLocalStorage`. Every `logger` call downstream picks it up automatically, so
service and repository signatures stay free of logging concerns. Logs are one JSON object per line.

### Operations

**Health.** `GET /api/v1/health`, unauthenticated; compose gates the frontend on it.

**Migrations.** The backend entrypoint waits for Postgres, runs `prisma migrate deploy`, seeds,
then starts. Create new ones with `pnpm prisma:migrate:dev --name <change>`.

**Headers.** `helmet()` with its defaults — this is a JSON API serving no HTML, so nothing needs
inline scripts or styles and the default CSP stands unmodified.

## API

All routes require `Authorization: Bearer <token>` except health.

| Method   | Path                | Notes                                 |
| -------- | ------------------- | ------------------------------------- |
| `GET`    | `/api/v1/health`    | No auth                               |
| `GET`    | `/api/v1/notes`     | The caller's notes, newest first      |
| `POST`   | `/api/v1/notes`     | `{ title, body }` → 201               |
| `PATCH`  | `/api/v1/notes/:id` | `{ title?, body? }`, at least one     |
| `DELETE` | `/api/v1/notes/:id` |                                       |
| `GET`    | `/api/v1/weather`   | `?latitude=&longitude=`, rate limited |

## Tests

```bash
pnpm test              # every workspace
pnpm --filter @app/backend test:watch
```

Tests run against fakes, not mocks of the code under test: `InMemoryNotesRepository` honours the
same interface as the Prisma one, and `FakeHttpClient` replays queued responses. That makes it
cheap to drive every branch of the error taxonomies — including the misconfigured-credentials path
— without a real outage or a deliberately broken key.

## Scripts

| Command              | Does                                        |
| -------------------- | ------------------------------------------- |
| `pnpm run setup`     | Prerequisites, `.env` files, install, build |
| `pnpm rename <name>` | Rebrand the `@app/*` scope                  |
| `pnpm test`          | All workspace tests                         |
| `pnpm typecheck`     | All workspaces in parallel                  |
| `pnpm format`        | Prettier over the repo                      |
| `pnpm docker:up`     | `docker compose up -d`                      |

## Dependencies and supply chain

`.npmrc` and `pnpm-workspace.yaml` encode a few deliberate rules:

- **Exact versions only** (`save-exact`) plus a committed lockfile, so two installs of the same
  commit cannot resolve differently.
- **A 7-day release cooldown** (`minimumReleaseAge`). Most malicious releases — typosquats,
  hijacked maintainer accounts — are caught within hours, so the window is worth waiting out.
- **Install scripts are denied by default** (`allowBuilds`). Each of the four entries names why it
  is there. A new dependency wanting to run code at install time fails the install until someone
  decides.
- **Lockfile-only resolution** (`prefer-frozen-lockfile`) and a **staleness check before any
  script** (`verify-deps-before-run`).

Note one thing that is _not_ in `allowBuilds`: `@tailwindcss/oxide`, Tailwind v4's native engine.
It ships its binary as os/cpu-gated optional dependencies and runs no install script, so it needs
no exception.

## License

MIT — see [LICENSE](LICENSE).
## Docker Image Optimization

Optimized the backend Docker image using a multi-stage build.

### Results

| Metric | Original | Optimized |
|---|---:|---:|
| Docker disk usage | 1.38 GB | 639 MB |
| Content size | 328 MB | 158 MB |

- Reduced Docker disk usage by approximately 53.7%.
- Separated build-time and runtime dependencies.
- Preserved Prisma Client generation and database migrations.
- Verified backend startup, database connectivity, and health checks.

### Validation

- Docker Compose deployment successful.
- PostgreSQL connection successful.
- Backend health endpoint: `/api/v1/health`
- Health response: `{"status":"ok"}`
