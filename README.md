# BeCafe Next.js + SQLite

This folder is a self-contained clone of the BeCafe admin app. It runs:

- **Next.js** for the admin UI
- **Node.js / Express** for the API
- **SQLite** for all application data

The original React and Node projects are separate. This clone uses one SQLite file and does not need PostgreSQL or Cassandra.

## What lives where

| Part | Path | Default URL |
| --- | --- | --- |
| Next.js UI | `D:\www\bit-bucket\becafe-dynamic-form\nextjs` | http://localhost:5174 |
| Node API | `nextjs/server` | http://localhost:3002 |
| SQLite database | `nextjs/server/data/becafe.sqlite` | file on disk |
| Uploaded files | `nextjs/server/uploads` | served by the API |
| API docs | `http://localhost:3002/api-docs` | Swagger UI |
| Health check | `http://localhost:3002/health` | JSON status |

Login page: http://localhost:5174/admin/login

## Cloned from GitHub (no database in the repo)

`server/data/becafe.sqlite`, `server/.env`, and `.env.local` are **not** in Git. A fresh `git clone` has schema + form JSON in the repo, but **you must create the SQLite file on that machine** (or copy it from your old PC).

**Fresh database (demo login, not your full migrated data):**

```bash
# Terminal 1 — API (from repo root)
cd server
copy .env.example .env          # Windows; use cp on Linux/macOS
# Edit server/.env: use relative paths (see .env.example), set JWT_SECRET and JWT_REFRESH_SECRET (32+ chars each)
mkdir data                      # skip if server/data already exists
npm install
npm run prisma:generate
npm run prisma:db:push
npm run sqlite:init
npm run prisma:seed
npm run dev
```

```bash
# Terminal 2 — Next.js (from repo root)
copy .env.example .env.local    # or create .env.local — see section below
npm install
npm run dev
```

Login: `admin@example.com` / `password123` (from seed). Optional: `npm run sqlite:seed` in `server` loads form definitions from `server/data/cassandra/form-migration` when present.

**Same data as your current machine:** stop the API on the old PC, copy `server/data/becafe.sqlite` (and `-wal` / `-shm` if they exist), fix `DATABASE_URL` / `SQLITE_PATH` in `server/.env` to the **new** path, then start API + Next.js. Do not rely on paths copied from another machine inside `server/.env`.

Demo users migrated from the current database:

- `admin@example.com` / `password123`
- `manager@example.com` / `password123`

## Architecture

```text
Browser
  -> Next.js :5174
       -> /api/v1/* proxy
            -> Node API :3002
                 -> Prisma + better-sqlite3
                      -> server/data/becafe.sqlite
```

The browser talks only to Next.js. Next.js forwards `/api/v1/*` to the Node API and injects the API key from `.env.local`.

One SQLite file holds both data sets:

1. **Relational tables** from the old PostgreSQL database, accessed through Prisma. Examples: `user_master`, `menus`, `roles`, `store_masters`, `login_history`.
2. **Document tables** for approvals, activity logs, and dynamic forms, stored in the same SQLite file. Examples: `dynamic_form_by_id`, `approval_request_by_id`, `activity_log_by_day`.

Redis stays disabled in this clone.

## Prerequisites

Install these on the target machine or server:

- Node.js **20 or newer**
- npm
- Git, if you copy the project from source control
- Build tools for native modules (`better-sqlite3`)
  - Windows: Visual Studio Build Tools with the C++ workload, plus Python if `npm install` asks for it
  - Linux: `python3`, `make`, and `g++`

Optional, only if you want to re-import relational rows from the original PostgreSQL container:

- Docker
- The original PostgreSQL container `node-mvc-postgres`

Optional database UI tools:

- Prisma Studio, already available through the API `package.json`
- [DB Browser for SQLite](https://sqlitebrowser.org/) — the closest match to MongoDB Compass for this project
- `sqlite3` command-line client

## Copy the project to another machine

Copy the whole `nextjs` folder. Include:

- `server/data/becafe.sqlite`
- `server/data/becafe.sqlite-wal` and `server/data/becafe.sqlite-shm` if those files exist
- `server/uploads`
- `server/.env`
- `.env.local`

Do **not** copy `node_modules` or `.next`. Reinstall dependencies on the new machine.

Stop the API before copying the SQLite files. SQLite uses WAL mode, so copying only `becafe.sqlite` while the API is running can miss recent writes.

If the WAL files are present, copy all three files together:

```text
server/data/becafe.sqlite
server/data/becafe.sqlite-wal
server/data/becafe.sqlite-shm
```

## Configure environment files

The current `.env` files contain absolute paths from the original Windows machine. Update them on every new machine.

### 1. API env: `server/.env`

Set the SQLite path to the new location. Use forward slashes.

Windows example:

```env
PORT=3002
DB_DRIVER=sqlite
DATABASE_URL="file:D:/apps/becafe-nextjs/server/data/becafe.sqlite"
SQLITE_PATH=D:/apps/becafe-nextjs/server/data/becafe.sqlite
REDIS_ENABLED=false
```

Linux example:

```env
PORT=3002
DB_DRIVER=sqlite
DATABASE_URL="file:/opt/becafe-nextjs/server/data/becafe.sqlite"
SQLITE_PATH=/opt/becafe-nextjs/server/data/becafe.sqlite
REDIS_ENABLED=false
```

Keep these values aligned with the frontend:

- `X_API_KEYS`
- `ENCRYPT_DECRYPT_KEY`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`

### 2. Next.js env: `.env.local`

```env
NEXT_PUBLIC_APP_NAME=my-react-app
NEXT_PUBLIC_API_BASE_URL=/api/v1
NEXT_PUBLIC_PUBLISHED_FORM_API_BASE_PATH=/api/v1
NEXT_PUBLIC_ENCRYPT_DECRYPT_KEY=
API_UPSTREAM=http://localhost:3002
X_API_KEYS=czVtZWFyY2hfa2V5LHRlc3Rfa2V5XzEyMyxkZXZfdGVzdF9rZXk=
```

If the API runs on another host or port, change `API_UPSTREAM`.

If this app is opened from another computer, keep `API_UPSTREAM` pointing at the API as seen **from the Next.js server**, usually `http://127.0.0.1:3002`. The browser still calls Next.js, and Next.js proxies to the API.

## First-time setup on a new machine

Open two terminals.

### Terminal 1: API

```bash
cd nextjs/server
npm install
npm run prisma:generate
npm run prisma:db:push
npm run sqlite:init
npm run dev
```

`prisma:generate` builds the Prisma client.  
`prisma:db:push` creates or updates relational tables.  
`sqlite:init` creates the approval, activity log, and dynamic form tables inside the same SQLite file.

If you already copied `server/data/becafe.sqlite` with data, these schema commands are safe to run. They add missing tables and leave existing rows in place.

### Terminal 2: Next.js

```bash
cd nextjs
npm install
npm run dev
```

Then open http://localhost:5174/admin/login.

Confirm the API is healthy:

```bash
curl http://localhost:3002/health
```

Expected services:

```json
{
  "database": "connected",
  "sqlite": "connected",
  "redis": "disabled"
}
```

`"sqlite": "connected"` means the SQLite file used by approvals, activity logs, and dynamic forms is open.

## Load data

### Option A: copy the existing SQLite file

This is the normal path for another local machine or server.

1. Stop the API on the source machine.
2. Copy `server/data/becafe.sqlite` and any `-wal` / `-shm` files.
3. Copy `server/uploads`.
4. Update `DATABASE_URL` and `SQLITE_PATH`.
5. Start the API and Next.js.

No PostgreSQL or Cassandra install is needed.

### Option B: import relational rows again from the original PostgreSQL container

Use this only on a machine that can reach the original PostgreSQL container. Approval, form, and activity-log rows already live in the SQLite file and are left in place.

```bash
cd nextjs/server
npm run prisma:db:push
npm run sqlite:init
npm run sqlite:migrate-data
```

The migrate script:

- reads PostgreSQL through `docker exec node-mvc-postgres psql`
- writes those relational rows to `server/data/becafe.sqlite`

Override the source container if needed:

```bash
set SOURCE_POSTGRES_CONTAINER=node-mvc-postgres
npm run sqlite:migrate-data
```

On Linux/macOS use `export` instead of `set`.

### Option C: empty database with seed users

If you do not copy the SQLite file and do not import live data:

```bash
cd nextjs/server
npm run prisma:db:push
npm run sqlite:init
npm run prisma:seed
```

Seed creates the default admin user. It does not recreate the full migrated dataset.

## Run on a server

Build and start both processes. Use a process manager such as PM2, systemd, or NSSM so they stay up after logout.

API:

```bash
cd nextjs/server
npm install
npm run prisma:generate
npm run prisma:db:push
npm run sqlite:init
npm run build:skip-tests
npm start
```

Next.js:

```bash
cd nextjs
npm install
npm run build
npm start
```

Production ports in this clone:

- Next.js: `5174`
- API: `3002`

Open firewall ports only for the UI if the API stays on localhost. Next.js proxies API calls, so browsers do not need direct access to port 3002.

Change these before putting the app on a shared server:

- `JWT_SECRET` and `JWT_REFRESH_SECRET`
- `X_API_KEYS`
- `ENCRYPT_DECRYPT_KEY`

Keep `ENCRYPT_DECRYPT_KEY` identical on the API and any client that encrypts payloads. The current frontend falls back to the same default alphabet when `NEXT_PUBLIC_ENCRYPT_DECRYPT_KEY` is empty.

## How the database is used

### File location

The API reads the database path from:

1. `SQLITE_PATH`, if set
2. otherwise `DATABASE_URL` when it starts with `file:`
3. otherwise `server/data/becafe.sqlite`

Prisma uses `DATABASE_URL`. The document-store adapter uses `SQLITE_PATH`. Keep both values pointing at the same file.

### Relational data through Prisma

Prisma models live under `server/src/application/databases/prisma/models`. The generated schema is `server/src/application/databases/prisma/schema.prisma`.

Useful commands, run from `nextjs/server`:

```bash
npm run prisma:generate
npm run prisma:db:push
npm run prisma:studio
npm run prisma:seed
```

SQLite does not support Prisma enums, so status fields are stored as strings such as `ACTIVE` and `INACTIVE`.

Date fields on many relational tables are Unix timestamps in seconds.

### Approval, activity, and form tables

Approvals, activity logs, and dynamic forms are ordinary SQLite tables in the same file. Repositories write them through `server/src/application/helpers/cassandra.helper.ts`, which runs SQL with `better-sqlite3`.

Document tables include:

- `approval_request_by_id`
- `approval_request_by_entity`
- `approval_request_by_type`
- `approval_request_feed`
- `approval_policy_by_entity_action`
- `approval_audit_log_by_request`
- `activity_log_by_day`
- `dynamic_form_by_id`
- `dynamic_form_by_status`
- `dynamic_form_version_by_form`
- `dynamic_input_type_by_id`
- `dynamic_validation_by_id`
- `dynamic_js_event_by_id`
- `dynamic_submission_by_form`
- `dynamic_audit_log_by_entity`

JSON payloads in these tables are stored as TEXT.

### Backup and restore

Stop the API, then copy the SQLite files and `server/uploads`.

To restore, stop the API, replace those files, then start the API again.

## See the database UI

### Prisma Studio

Prisma Studio shows the relational tables such as users, menus, stores, and login history.

From `nextjs/server`:

```bash
npm run prisma:studio
```

Open http://localhost:5555.

Prisma Studio reads `DATABASE_URL` from `server/.env`. If Studio opens an empty database, the path in `DATABASE_URL` is wrong for that machine.

Prisma Studio lists the Prisma models. The approval, activity, and form tables are in the same file. Use the architecture page or DB Browser to see every table.

### Database architecture page

This is the project view of the schema: every table, column, key, and row count.

From `nextjs` or `nextjs/server`:

```bash
npm run db:architecture
```

Open `nextjs/server/data/db-architecture.html` in a browser.

Regenerate that file after schema changes. It reads the live SQLite file and does not require a separate database server.

### DB Browser for SQLite

This is the closest tool to MongoDB Compass for this project. Install it, then open the SQLite file and browse tables, columns, indexes, and rows.

1. Install [DB Browser for SQLite](https://sqlitebrowser.org/).
2. Stop the API, or open the file read-only if the API must stay up.
3. Open `nextjs/server/data/becafe.sqlite`.
4. Use **Browse Data** to inspect tables.
5. Use **Execute SQL** for queries.

Useful queries:

```sql
SELECT id, email, status FROM user_master;
SELECT COUNT(*) FROM menus;
SELECT COUNT(*) FROM store_masters;
SELECT form_id, name, status FROM dynamic_form_by_id;
SELECT COUNT(*) FROM approval_request_by_id;
SELECT COUNT(*) FROM activity_log_by_day;
```

### sqlite3 command line

```bash
sqlite3 nextjs/server/data/becafe.sqlite
```

Then:

```sql
.tables
.schema user_master
SELECT email, status FROM user_master;
SELECT COUNT(*) FROM dynamic_form_by_id;
SELECT COUNT(*) FROM approval_request_by_id;
.quit
```

On Windows, if `sqlite3` is not installed, use DB Browser or Prisma Studio.

## npm scripts

From `nextjs`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js on port 5174 |
| `npm run build` | Build the Next.js app |
| `npm start` | Start the built Next.js app on port 5174 |
| `npm run server:dev` | Start the API from the parent folder |
| `npm run server:migrate` | Re-import PostgreSQL relational rows into SQLite |
| `npm run db:architecture` | Write `server/data/db-architecture.html` |

From `nextjs/server`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the API on port 3002 |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:db:push` | Sync relational tables into SQLite |
| `npm run sqlite:init` | Create approval, activity, and form tables in SQLite |
| `npm run sqlite:migrate-data` | Copy live Postgres relational rows into SQLite |
| `npm run db:architecture` | Write `data/db-architecture.html` |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run prisma:seed` | Seed default relational data |

## Troubleshooting

**API starts, but login returns `Invalid API Key`**  
`X_API_KEYS` in `server/.env` and `.env.local` must match. Restart both processes after changing env files.

**`Error: P1003` or Prisma cannot open the database**  
`DATABASE_URL` still points at the old machine path. Update it to the new absolute path.

**Health check shows database errors**  
Confirm `server/data/becafe.sqlite` exists and the process user can read and write that folder.

**`better-sqlite3` fails during `npm install` (Node 26, node-gyp / Python errors)**  
`better-sqlite3` 11.x has no Windows prebuild for Node 26, so npm tries to compile and asks for Python and C++. Use **`better-sqlite3` ≥ 12.10.0** (this repo pins `^12.11.1`): pull latest, delete `server/node_modules`, run `npm install` in `server`. No build tools needed on Node 26 when the prebuilt binary downloads. On **Node 20 only**, 12.10+ may compile from source unless you use Node 22+ or install the C++ workload from Prerequisites.

**Port 5174 or 3002 is already in use**  
Stop the other process, or change the Next.js port in `package.json` and the API `PORT` in `server/.env`. If you change the API port, also change `API_UPSTREAM`.

**Store Master stays on “Loading data...” for about 15 seconds**  
The form looks up country options from an external API. If that remote API times out, the list still appears after the timeout.

**Copied database looks empty**  
The API was running during the copy, and only `becafe.sqlite` was copied. Stop the API and copy the `-wal` and `-shm` files too, or copy again after a clean shutdown.

**Prisma Studio does not show forms or approvals**  
Those rows are SQLite tables outside the Prisma model list. Run `npm run db:architecture` and open `server/data/db-architecture.html`, or open the same SQLite file in DB Browser for SQLite.
