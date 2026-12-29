# Knowledge Transfer: Dynamic Form Builder (Frontend)

## Purpose

The frontend provides an administration UI for defining reusable forms and a React
runtime for displaying submitted form schemas. A published form can also seed a
generated CRUD module. The goal is to let trained administrators configure common
data-entry screens without asking a developer to hand-build each form and screen.

This guide describes the frontend in this repository. The paired backend guide is
[`../../backend/node-architecture/KT.md`](../../backend/node-architecture/KT.md).

## What is available

### Form Builder

Open **Admin > Form Builder > Forms**. The builder includes:

- Managed **input type** and **validation** catalogs.
- Form identity, description, required module URL, SEO metadata, and ordered fields.
- Field configuration: stable field ID, label, input type, placeholder, defaults,
  CSS class, choices, API-backed options, and field validations.
- Dependent select fields: choose a parent select and an options API endpoint. For
  example, State -> District -> City.
- Form preview and generated JSON for inspection and export.
- Draft save, publish, activate/deactivate, edit/version, and delete operations.
- Submission list/detail and configuration audit-log screens where permitted.

Publishing creates a versioned form snapshot. Changes to a published definition are
made as a new draft rather than silently changing the published version. Form module
URLs must be an admin route such as `/admin/staff-management`; keep the URL unique,
stable, and consistent with the eventual frontend menu route.

### Generated CRUD modules

The workflow has two separately reported stages:

1. **Create Module** queues backend CRUD scaffolding. The backend worker generates
   the API/resource and Prisma migration, applies the migration, rebuilds and restarts
   the Compose app, then waits for health before reporting completion.
2. **Create Frontend Module** generates the frontend feature, registers routes and
   API endpoints, creates a menu entry, and opens the generated module after a short
   delay. The menu dialog supports either popup-based Create/Edit or dedicated
   `/create` and `/edit/:id` pages.

Generated features follow this project’s templates and standard API conventions.
Depending on the chosen options, they include list/search/filter/sort/pagination,
Create/Edit/View/Delete, import/export, and approval UI/API hooks.

**Important:** the backend API container cannot start the host-side code generator.
On the machine that owns the backend checkout and Docker daemon, start one worker
before requesting backend generation:

```powershell
Set-Location D:\path\to\node-architecture
npm run module-creation:worker
```

Keep its terminal open while the job runs. Do not start a second worker. The worker
processes queued jobs and is expected to remain running while it watches the queue.
If the form status remains **queued**, check that worker first; queued is not the same
as actively generating.

## Roles, menus, and RBAC

The app uses JWT authentication and route/menu permissions. Sidebar entries are loaded
from the backend menu tree; they are not maintained as a hard-coded frontend list.
Routes are protected by route permission guards, and generated module screens check
the actions assigned to the signed-in user.

The backend’s dynamic-form administration endpoints currently require an authenticated
`admin` or `super_admin` role. This includes managing catalogs and forms, publishing,
managing submissions, and reading builder audit logs. The public/runtime form lookup
and submission endpoints use optional authentication as configured in the API.

Generated resource routes are wired into the project’s permission system. An
administrator must configure the menu and grant the intended roles only the actions
they need (for example: view, add, edit, delete, export, import, status, or approval).
The frontend hiding/disabling an action is a UX control; backend authorization remains
the security boundary. Do not assume that a seeded `Manager` or `User` role has form
builder access: verify role assignment and API authorization in the target environment.

### Suggested responsibility split

| Stakeholder | Responsibility |
|---|---|
| Organisation / product owner | Define data ownership, retention, privacy, form purpose, required fields, who may submit, and approval needs. |
| Platform / DevOps | Own environments, secrets, database backups, Docker, worker uptime, monitoring, and deployment/restart policy. |
| Developer | Maintain shared input/validation catalogs, API integrations, templates, migration safety, tests, and permission wiring. |
| Form administrator / steward | Configure approved forms, test validation and options, publish versions, manage lifecycle, and review submissions under assigned permissions. |
| Business user | Submit or review data only through the menu/actions assigned to their role. |

These are operational responsibilities, not additional hard-coded application roles.
Map them to the organisation’s approved RBAC roles and menu permissions.

## Developer integration contract

### Field data and dependent selects

- Every field needs a unique, stable `fieldId`; generated API property names derive
  from those IDs.
- Input types and validation rules must exist and be active in the backend catalogs.
- A rule must apply to the selected input type and provide the parameter expected by
  that rule.
- For a cascading select, the parent must be an earlier select/cascading-select field
  in the same form; provide the API URL and correct parent query parameter contract.
- Return option records in a shape the dynamic form option mapper understands. Test
  the initial load, parent change, clearing child selections, empty results, and errors.
- Do not put credentials or privileged API secrets into form JSON or browser bundles.

### Adding an options API

1. Implement and protect the reference-data API on the backend according to its
   sensitivity and intended submitter.
2. Return an explicit stable value (usually an ID) and user-facing label.
3. Configure the API URL in the form field; for dependent options, configure its parent
   field and verify how the backend endpoint accepts the parent's selected value.
4. Test with real roles and representative empty/error responses before publishing.

## Setup on another workstation

### Prerequisites

- Git and network access to both repositories.
- Node.js **24 or newer** for the backend. Use the same Node 24 LTS line for both
  repositories to avoid runtime/toolchain mismatch.
- npm (lockfiles are committed; use `npm ci` rather than an unconstrained install).
- Docker Desktop with Docker Compose v2 and enough memory/disk for PostgreSQL,
  Cassandra, Redis, and the API containers. Cassandra is required by the configured
  form-builder data/approval stack; Redis can be configured off for some environments.
- Permission to create local environment files and bind the configured ports
  (backend API 3000, Vite 5173, PostgreSQL 5432, Cassandra 9042, Redis 6380 by default).

### Repeatable local setup

Use the paired backend checkout and follow its
[`KT.md`](../../backend/node-architecture/KT.md) for environment configuration. A
typical Windows PowerShell setup is:

```powershell
# Backend dependencies and configuration (one time per checkout)
Set-Location D:\path\to\node-architecture
npm ci
Copy-Item .env.example .env
# Edit .env with unique local secrets and correct database/service settings.

# Start the API and infrastructure using the repository's Compose configuration.
docker compose up --build -d

# Install and start the frontend in a second terminal.
Set-Location D:\path\to\admin-react-architechure
npm ci
Copy-Item .env.example .env
# Set API_UPSTREAM=http://localhost:3000 and set the matching X_API_KEYS value.
npm run dev
```

For the default Compose development service, the backend bootstraps `.env.development`
when needed and loads `.env` for Compose substitutions and application overrides. The
backend's local-process profile instead uses `.env.local`; use the matching documented
backend script/profile when choosing that mode.

Before creating a backend module, start the worker in a separate terminal from the
backend project root:

```powershell
Set-Location D:\path\to\node-architecture
npm run module-creation:worker
```

Verify backend `/health`, sign in, and confirm the Forms screen loads before testing a
job. On a clean database, follow the backend guide's documented migration and seeding
sequence. Do not run destructive reset/volume-removal commands against a shared
environment.

### Integrating into an existing application

There is no supported universal one-command merge that can safely reconcile arbitrary
React applications, route trees, API clients, environments, and RBAC schemas. Treat
these two repositories as a tested integration pair:

1. Create a branch and take a backup of the target app and databases.
2. Align Node/npm versions, React/TypeScript/Vite conventions, backend API version,
   authentication/encryption, and database provider before merging.
3. Bring in the shared builder/runtime code and generator templates; do not copy demo
   generated CRUD feature folders as though they were builder infrastructure.
4. Reconcile route constants, API endpoint constants, menu/permission seeds, Prisma
   schema/migrations, Cassandra initialization, Vite proxy, and environment variable
   names with the host project.
5. Keep generated routes behind the host's route-authorization mechanism, and confirm
   corresponding server-side authorization for every API action.
6. Install from lockfiles, configure non-production credentials, start dependencies,
   apply migrations/seeders in a disposable environment, and run tests/builds.
7. Generate one disposable sample module, verify migration and restart, test CRUD and
   role restrictions, then promote the integration through normal review/deployment.

Do not promise “without any failure”: machine configuration, secrets, ports, schema
history, API contracts, and authorization differ between projects. A reviewed setup
script and CI checks can make the process repeatable, but cannot replace environment
validation and a rollback plan.

## Demo checklist

1. Sign in with an approved demo account and open **Form Builder > Forms**.
2. Show a draft form, the required module URL, field ordering, validations, and JSON
   preview.
3. Show a State -> District -> City cascade or another API-backed field.
4. Save a draft and publish it; explain versioned publishing.
5. With a unique sample form, click **Create Module** and explain queued vs running.
   The host worker terminal should show progress. Wait for the backend-complete
   message, including migration/restart/health.
6. Click **Create Frontend Module**, choose popup or separate-page experience, and
   create the menu with the least-privilege role permissions.
7. Demonstrate create, list, edit, delete, and then verify the record is gone.
8. End by showing that a restricted role cannot see or execute ungranted actions.

Use a disposable demo environment and synthetic data. Do not demonstrate with
production personal or confidential data.

## Quality and support

Frontend checks:

```powershell
npm run build
npm test
npm run lint
```

Backend module jobs are persisted under the backend `logs/module-creation-jobs`
directory. Inspect the specific job file for `queued`, `running`, `completed`, or
`failed` and its error/result; check the worker terminal and Docker logs. A completed
job means the worker saw the generated artifacts, ran schema/migration steps, restarted
Compose, and passed its configured health wait; still test the generated module's CRUD
and permissions.

## Current constraints to communicate

- Backend module generation requires a running host-side worker and may rebuild/restart
  the Compose API stack. A short API interruption and browser re-authentication may
  occur.
- The default development Compose setup is not a production deployment strategy. Use
  environment-specific secrets, persistent storage, backups, TLS, logging, and an
  approved rollout plan for production.
- Forms can be versioned and audited, but organisations still need to define ownership,
  retention, data classification, and review policy.
- Generated modules follow current templates; new fields, workflows, integrations, or
  nonstandard authorization rules may still require developer work.
