# Knowledge Transfer: Dynamic Form Builder (Backend)

## Purpose and scope

This backend supplies authenticated form-builder administration APIs, published form
runtime APIs, persistent catalogs/configuration/submissions, and a background Hygen
workflow that generates conventional backend CRUD modules. It is an extension of the
Node Architecture API, not a standalone service: it uses the host project's
authentication, data stores, logging, validation, Docker, and RBAC patterns.

The paired React guide is
[`../../admin/admin-react-architechure/KT.md`](../../admin/admin-react-architechure/KT.md).

## Architecture

### Existing backend foundation

- Node.js 24+, TypeScript, Express 5, layered Routes -> Controllers -> Services ->
  Repositories.
- Prisma/PostgreSQL for relational CRUD resources and generated module schemas.
- Cassandra for configured dynamic-form records, versions, submissions/audit and the
  broader approval/activity-log workloads described in the project README.
- Redis is available for caching/token blacklist; it can be disabled by environment.
- JWT authentication, role/menu/action authorization, Zod request validation, request
  encryption/decryption middleware, Pino logging, Swagger/OpenAPI, Docker Compose.

### Form Builder flow

1. Administrators maintain input type and validation catalogs.
2. The builder creates/updates drafts and validates fields against active catalogs.
3. Publish snapshots a form as a version; runtime lookup returns a published version.
   Starting an edit from a published form creates a new draft.
4. Runtime form submissions are validated against the published schema and stored
   separately from CRUD module rows.
5. Form configuration events are auditable.
6. A separate module-creation job generates a conventional backend resource from a
   published form's field list, regenerates Prisma schema/client, applies migrations,
   rebuilds and restarts Compose, and waits for API health.
7. The frontend generator creates a React resource feature and menu after backend
   generation is complete.

### Main code locations

| Concern | Location |
|---|---|
| HTTP contract / auth / validation wiring | `src/application/routes/dynamic-form-builder.routes.ts` |
| Form business rules / validation / versioning | `src/application/services/dynamic-form-builder.service.ts` |
| Persisted builder/job types | `src/application/dynamic-form-builder/` |
| Controllers and repositories | `src/application/controllers/`, `src/application/repositories/` |
| Request schemas | `src/application/validations/dynamic-form-builder.schema.ts`, `module-creation.schema.ts` |
| Prisma model fragments and migrations | `src/application/databases/prisma/models/`, `migrations/` |
| Cassandra schema/bootstrap | `src/application/databases/cassandra/` |
| Backend CRUD generator templates | `_templates/crud/new/` |
| Module queue worker | `scripts/module-creation-worker.cjs` |
| Persisted job files and reservations | `logs/module-creation-jobs/`, `logs/module-creation-reservations/` |

## Form-builder capabilities

- CRUD and active/inactive lifecycle for input types and validation definitions.
- Draft forms with a required module route, SEO metadata, fields, option sources, and
  validation rules.
- Field catalog compatibility checks and parameter validation on the server.
- Cascading selects require a parent select in the same form and an options API URL.
- Immutable published version snapshots and new-draft-from-published workflow.
- Published form lookup and validation of submissions against the selected published
  version.
- Paginated form/submission lists and configuration audit-event views.
- Backend module queue/status/existence endpoints; generated CRUD entities use
  PostgreSQL/Prisma and the project's standard backend architecture.

The generated resource layer is separate from the dynamic form submission store:
generated CRUD creates domain records in its relational resource model, whereas a
dynamic form submission is stored as a submission against a published form.

## API contract

The backend API prefix is `/api/v1`; local Swagger is `/api-docs`.

Builder API families include:

- `/input-types` and `/validations` (catalog administration).
- `/forms` (admin list/create/update/status/delete), `/forms/:id/publish`,
  `/forms/:id/drafts`, and `/forms/:id` published/runtime lookup.
- `/forms/:id/submissions`, `/forms/:id/submissions/:submissionId`,
  `/submissions`, and `/audit-logs`.
- `/forms/module_creation`, `/forms/module_creation/:jobId`,
  `/forms/module_creation/status`, and `/forms/module_creation/exists`.

Use Swagger/OpenAPI from the running backend for the current full payload contract.
Do not hard-code response shapes based only on the abbreviated guide.

## Roles and RBAC

The seeded application roles include `super_admin`, `Manager`, and `User`.
Dynamic-form catalog and form administration routes use the backend `adminOnly`
middleware: authenticated `admin` or `super_admin`. Consequently, merely assigning a
frontend menu to a `Manager` or `User` does not grant those roles access to the
protected builder APIs.

Published form lookup and form submission routes use optional authentication as
implemented in the route table; decide whether that is suitable before exposing forms
to anonymous users. Module-creation queue/status routes currently use optional
authentication in the router. For production, review exposure, API-key requirements,
rate limits, and authorization policy before allowing arbitrary users to request
source-code generation.

Generated CRUD module routes use the project's normal role/menu/action permission
mechanism. The generator wires feature endpoints and routes; operators must grant
least-privilege actions (for example, view/add/edit/delete/import/export/approval) to
the intended roles and verify authorization on the server. Client-side route guards
and hidden buttons are not substitutes for backend authorization.

### Organisation responsibilities

- **Product/data owner:** approve purpose, data fields, classifications, retention,
  consent, submission audience, and version/deprecation policy.
- **Platform/security:** provision environments and secrets, restrict generator/API
  access, secure databases, backups, network access, and production deployments.
- **Developer/platform maintainer:** own catalog semantics, schema migrations,
  reference API contracts, generated templates, worker health, compatibility, tests,
  and safe rollout.
- **Form steward:** configure and validate fields, publish only reviewed definitions,
  and manage submissions within assigned role permissions.
- **Role administrator:** maintain menu assignments and action grants with least
  privilege; periodically review them.

Operational labels above are not built-in app role names; map them to the organisation's
RBAC configuration.

## Module creation worker

The REST API running inside Docker cannot start a process on the Docker host. It writes
a JSON job to the shared backend logs directory and returns a queued job/status URL.
On the machine containing this checkout and Docker daemon, start the worker from the
backend root:

```powershell
Set-Location D:\path\to\node-architecture
npm run module-creation:worker
```

Keep one worker process running. It polls the queue and processes queued jobs. Do not
launch multiple workers; the supported setup is a single host worker. It requires host
access to Node/npm, Hygen, generated source files, and Docker Compose.

### Job lifecycle

`queued` -> `running` -> `completed` or `failed`.

`completed` is reported after scaffold execution, Prisma generation, database migration,
Compose build/up, and the configured post-restart health wait. Read the corresponding
`logs/module-creation-jobs/<job-id>.json` and worker output for details. A stuck `queued`
job means no worker is picking it up; a `running` job should be debugged from worker
output and build/migration state. Do not delete jobs/reservations casually or mark a
job complete manually. Investigate partial generated artifacts and use the supported
retry/cleanup procedure.

## Setup on a new developer system

### Prerequisites

- Node.js 24+ and npm.
- Docker Desktop / Docker Compose v2; enough CPU, RAM, and disk for PostgreSQL,
  Cassandra, Redis, and API image builds.
- Git, access to both repositories, and local rights to bind ports and create files.
- Environment-specific database/API/JWT/encryption values. Do not copy production
  secrets into a developer machine or commit `.env*` files.
- Backend ports are configurable; defaults include API 3000, PostgreSQL 5432,
  Cassandra 9042, and Redis 6380. Vite uses 5173 by default.

### Local development (Windows PowerShell)

```powershell
# Backend
Set-Location D:\path\to\node-architecture
npm ci
Copy-Item .env.example .env
# Edit .env with unique local credentials/secrets and correct URLs.
docker compose up --build -d
curl.exe http://localhost:3000/health

# Frontend in another terminal
Set-Location D:\path\to\admin-react-architechure
npm ci
Copy-Item .env.example .env
# Set API_UPSTREAM=http://localhost:3000 and matching X_API_KEYS.
npm run dev

# Backend job worker in another terminal (needed for Create Module)
Set-Location D:\path\to\node-architecture
npm run module-creation:worker
```

For a fresh database, use the backend README's migration, seed, and Cassandra-init
instructions appropriate to the chosen environment. Confirm health and signed-in API
access before generating anything.

`npm ci` uses the committed package lock. Do not mix package managers or delete lock
files as part of routine setup. The development Compose file has convenience defaults;
replace development credentials/secrets before any shared or deployed use. Maintain
backups before migration tests.

## Merging into another backend

This repo does not provide a universal zero-failure installer for arbitrary existing
systems. Before merge:

1. Assess framework/runtime, route and middleware conventions, API prefix, identity
   claims, API-key/encryption behavior, and whether PostgreSQL/Cassandra are available.
2. Back up code/data and merge in a branch. Do not overwrite another application's
   existing route, RBAC, Prisma, Cassandra, or environment configuration wholesale.
3. Adapt builder routes/controllers/services/repositories to the host's layered
   architecture and authorization policy.
4. Reconcile schema and migrations; keep published version history and submission
   storage semantics. Never run schema reset against shared/production data.
5. Port Hygen templates, worker, queue/reservations, Docker build/restart logic, and
   only the required injected registrations. Preserve existing module integrations.
6. Align frontend field types, API URLs, cascade query params, authentication, and
   error/validation formats.
7. Run migrations and tests on a disposable database, test the worker end-to-end,
   verify no unintended routes/permissions are exposed, and retain a rollback.

“Single step without any failure” cannot be promised across unknown schemas, secrets,
services, policies, and host architectures. A CI-checked bootstrap script can automate
known prerequisites, but it should fail loudly on missing config, incompatible schema,
or unhealthy dependencies rather than silently report success.

## Validation and runbook

Useful repository commands:

```powershell
npm run prisma:generate
npm run prisma:migrate:status
npm run test -- --runInBand src/tests/unit/services/module-creation.service.test.ts
npm run test:ci
npm run lint
npm run build:skip-tests
docker compose ps
docker compose logs -f app
```

Use the exact scripts in `package.json` for the target branch. The default Compose
development service bootstraps `.env.development` when needed and also reads `.env`;
Compose uses `.env` for variable substitution and the app service loads it after
`.env.development`. Keep the effective values consistent. Local-process and
profile-based modes use their corresponding `.env.<environment>` files. Some build scripts run
tests as a prebuild; `build:skip-tests` skips that pre-step and is not a replacement for
CI. Check `/health` after a restart and `/health/migrations` where configured.

## Production and operational considerations

- Restrict who can create backend modules: generation writes files, changes schema,
  migrates data, rebuilds an image, and restarts a service.
- Plan for API downtime during Compose rebuild/up in the current single-stack workflow.
  Production use needs a deployment strategy appropriate for availability requirements.
- Use unique secrets, TLS, private network policies, managed/persistent data stores,
  monitoring, log retention, tested backups, and change approvals.
- Review every generated migration and route permission set before deployment.
- Establish ownership and retention/deletion rules for form submissions and audit
  events. Versioning and audit data do not themselves define a legal retention policy.
