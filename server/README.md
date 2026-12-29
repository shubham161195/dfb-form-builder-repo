# Node Architecture

Production-ready Node.js REST API built with **TypeScript**, **Express 5**, and a layered MVC-style architecture. Uses **Prisma** as the primary ORM (PostgreSQL), **Apache Cassandra** for maker-checker approvals, activity logs, and dynamic-form data, **Redis** for caching and token blacklist, **JWT** authentication, **RBAC**, **Zod** validation, **email/SMS** notifications, **Swagger** API docs, and **Hygen** code generation for CRUD scaffolding.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Requirements](#requirements)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Architecture](#architecture)
- [Configuration Files](#configuration-files)
- [Environment Variables](#environment-variables)
- [Database Configuration](#database-configuration)
- [Migration & Seeder Commands](#migration--seeder-commands)
- [NPM Scripts Reference](#npm-scripts-reference)
- [Authentication & Authorization](#authentication--authorization)
- [API Documentation](#api-documentation)
- [Approval Workflow](#approval-workflow)
- [Email & SMS Notifications](#email--sms-notifications)
- [Validation Approach](#validation-approach)
- [Error Handling](#error-handling)
- [Logging Configuration](#logging-configuration)
- [File Storage](#file-storage)
- [Redis](#redis)
- [Monitoring & APM](#monitoring--apm)
- [Testing](#testing)
- [Code Generation (Hygen)](#code-generation-hygen)
- [Docker Setup](#docker-setup)
- [Deployment](#deployment)
- [Coding Standards](#coding-standards)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [License](#license)

---

## Project Overview

This project is a modular backend API template designed for enterprise-style applications. It separates HTTP concerns from business logic and data access, supports role-based access control tied to admin menus, and includes tooling for rapid CRUD resource generation.

**Base API path:** `/api/v1`

| Endpoint | URL |
|----------|-----|
| Application | [http://localhost:3000](http://localhost:3000) |
| Swagger UI | [http://localhost:3000/api-docs](http://localhost:3000/api-docs) |
| Swagger JSON | [http://localhost:3000/api-docs.json](http://localhost:3000/api-docs.json) |
| Health check | [http://localhost:3000/health](http://localhost:3000/health) |
| Migration health | [http://localhost:3000/health/migrations](http://localhost:3000/health/migrations) |

---

## Features

| Area | Description |
|------|-------------|
| **Layered architecture** | Routes → Controllers → Services → Repositories → Prisma |
| **Authentication** | JWT access + refresh tokens, token rotation, logout blacklist |
| **Authorization (RBAC)** | Role–menu permissions with granular actions (view, add, edit, delete, export, status, approval) |
| **User management** | CRUD, active list, branch assignment |
| **Role & menu management** | Hierarchical menus, permission assignment per role |
| **Branch management** | Tree structure, children, descendants, root branches |
| **Geo masters** | State, district, and city reference data (Hygen-generated CRUD) |
| **Approval (maker-checker)** | Cassandra-backed approval requests, policies, and apply handlers |
| **Notifications** | Email (Nodemailer + templates) and SMS with `notification_logs` audit trail |
| **File uploads** | Local or S3 storage, presigned URLs, metadata tracking |
| **Custom crypto** | Request/response encrypt–decrypt helpers for sensitive payloads |
| **Validation** | Zod schemas on all request inputs |
| **Caching** | Redis for RBAC permissions, file lists, and other hot paths |
| **Logging** | Pino with console + daily file outputs (`info` / `error` / `combined`) |
| **Activity logging** | `logActivity()` dual-writes to pino files + Cassandra `activity_log_by_day` |
| **Dynamic form builder** | Cassandra-backed input/validation catalogs, immutable published versions, validated submissions, and configuration audit events |
| **Monitoring** | Prometheus metrics endpoint (optional), New Relic APM (optional) |
| **Security** | Helmet, CORS, rate limiting, speed limiting, API key middleware, bcrypt passwords |
| **API docs** | Swagger/OpenAPI via swagger-jsdoc |
| **Code generation** | Hygen CRUD scaffolder with Prisma model, approval handlers, tests, and route registration |
| **Testing** | Jest unit tests organized by layer (routes, controllers, services, repositories, validations) |
| **Multi-environment** | Dedicated `.env.*` files and npm scripts for local / development / testing / staging / uat / production |
| **Docker** | Multi-stage Dockerfile with PostgreSQL + Redis + Cassandra Compose stack and per-env app profiles |

---

## Technology Stack

| Category | Technology |
|----------|------------|
| Runtime | Node.js >= 24 |
| Language | TypeScript 5.x |
| Framework | Express 5 |
| ORM | Prisma 5 (PostgreSQL) |
| Database | PostgreSQL (Prisma) + Apache Cassandra (approval engine, activity logs, dynamic forms) |
| Cache | Redis (ioredis) |
| Validation | Zod 4 |
| Auth | jsonwebtoken, bcryptjs |
| Email | Nodemailer, Handlebars / EJS templates |
| SMS | HTTP provider client (configurable API URL) |
| Logging | Pino, pino-pretty, pino-roll |
| Testing | Jest, ts-jest, Supertest |
| API docs | swagger-jsdoc, swagger-ui-express |
| File storage | AWS S3 SDK, local filesystem |
| Monitoring | prom-client, express-prom-bundle, New Relic, OpenTelemetry |
| Dev tooling | ESLint, Prettier, Husky, Hygen, nodemon, ts-node, dotenv-cli, cross-env |
| Containerization | Docker, Docker Compose |

---

## Requirements

- **Node.js** >= 24
- **PostgreSQL** 14+ (primary database for Prisma)
- **Apache Cassandra** 4.x (approvals, activity logs, and dynamic form storage; set `CASSANDRA_ENABLED=false` only when none are used)
- **Redis** (optional — caching, sessions, JWT blacklist; set `REDIS_ENABLED=false` to disable)
- **Docker & Docker Compose** (optional, for containerized development)

---

## Quick Start

### Recommended (multi-environment)

Copy the template to a named env file, then run the matching script (loads that file via `dotenv-cli` and sets `NOENV=true`):

```bash
git clone https://github.com/Vinoddhakad18/node-architecture.git
cd node-architecture
npm install
cp .env.example .env.local
# Edit .env.local — set DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET (min 32 chars, distinct), etc.
```

Ensure PostgreSQL and Cassandra are running, then:

```bash
npm run prisma:migrate
npm run prisma:seed
npm run cassandra:init   # when CASSANDRA_ENABLED=true
npm run dev:local
```

Other targets: `dev:development`, `dev:testing`, `dev:staging`, `dev:uat`, `dev:production` (each expects `.env.<name>`).

### Classic `.env` + `npm run dev`

`npm run dev` still requires a root `.env` file (unless `NOENV=true`):

```bash
cp .env.example .env
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

### Fresh start (migrate + seed + dev)

```bash
npm run dev:fresh
```

### Default seeded credentials

After `prisma:seed`, these users are available (password: `password123`):

| Email | Role |
|-------|------|
| `admin@example.com` | super_admin |
| `manager@example.com` | Manager |

---

## Project Structure

```
node-architecture/
├── _templates/                    # Hygen CRUD code-generation templates
├── docker/
│   ├── postgres/                  # PostgreSQL Docker image & init SQL
│   ├── redis/                     # Redis Docker image & config
│   └── cassandra/                 # Cassandra Docker image for approval store
├── monitoring/
│   ├── prometheus/                # Prometheus config (optional stack)
│   └── grafana/                   # Grafana provisioning (optional stack)
├── scripts/
│   └── docker-dev-entrypoint.sh   # Docker dev container startup helper
├── src/
│   ├── application/
│   │   ├── approval/              # Maker-checker types, enums, apply & pending-storage handlers
│   │   ├── activity-log/          # Activity log types
│   │   ├── errors/                # AppError & HTTP exception classes
│   │   ├── config/                # Logger, Redis, JWT, email, SMS, storage, metrics, database
│   │   ├── constants/             # HTTP, RBAC, cache, approval, user, error constants
│   │   ├── controllers/           # HTTP request handlers
│   │   ├── services/              # Business logic & orchestration (incl. email/SMS)
│   │   ├── repositories/          # Prisma data access layer
│   │   ├── dtos/                  # Data transfer objects (API response mapping)
│   │   ├── routes/                # Express route definitions
│   │   ├── middleware/            # Auth, validation, errors, uploads, logging
│   │   ├── validations/           # Zod request schemas
│   │   ├── library/               # Pure clients (email templates/SMTP, SMS provider)
│   │   ├── workers/               # Background Excel export workers
│   │   ├── databases/
│   │   │   ├── prisma/            # Prisma schema, models, enums, migrations, seeders, scripts
│   │   │   └── cassandra/         # Cassandra schema, sequences, approval workflow store
│   │   ├── events/                # Event emitter & handlers
│   │   ├── helpers/               # Redis, Cassandra, activity-log, utilities
│   │   ├── interfaces/            # TypeScript interfaces (env, storage, email, SMS, common)
│   │   └── utils/                 # JWT util, uptime, migration health
│   ├── environment/               # Per-env defaults (local, development, testing, staging, uat, production)
│   ├── tests/
│   │   ├── unit/                  # Unit tests by layer (routes, controllers, services, …)
│   │   ├── e2e/                   # End-to-end HTTP tests
│   │   ├── helpers/               # Shared test utilities
│   │   ├── mocks/                 # Prisma, logger mocks
│   │   └── setup.ts               # Global Jest setup
│   ├── app.ts                     # Express app factory
│   ├── config.ts                  # Environment config loader
│   ├── server.ts                  # Server entry point
│   └── swagger.ts                 # Swagger/OpenAPI spec builder
├── .env.example                   # Environment variable template
├── .env.local | .env.development | .env.testing | .env.staging | .env.uat | .env.production
├── docker-compose.yml             # PostgreSQL + Redis + Cassandra + per-env app profiles
├── Dockerfile                     # Multi-stage local/dev/test/prod image
├── jest.config.js                 # Jest configuration
├── tsconfig.json                  # TypeScript compiler options
├── .eslintrc.js                   # ESLint rules
├── .prettierrc                    # Prettier formatting rules
├── nodemon.json                   # Dev server watch config
└── package.json
```

### Key module explanations

| Folder | Purpose |
|--------|---------|
| `controllers/` | Parse HTTP input, call services, format responses via DTOs |
| `services/` | Business rules, caching, duplicate checks, orchestration |
| `repositories/` | Prisma queries; extends `BaseRepository` for shared CRUD |
| `validations/` | Zod schemas consumed by `validateRequest` middleware |
| `middleware/` | Cross-cutting concerns: auth, RBAC, logging, errors, uploads |
| `dtos/` | Maps Prisma models to API-friendly response shapes |
| `approval/` | Approval types/enums, apply handlers, and pending-storage registry |
| `activity-log/` | Activity log record and list query types |
| `errors/` | `AppError` and HTTP exception classes used across layers |
| `library/` | Transport-only email/SMS clients (no business logging) |
| `databases/prisma/models/` | Split Prisma model files merged at build time |
| `databases/prisma/seeders/` | Modular seed files (branches, roles, menus, users, permissions, approval policies) |
| `environment/` | Base config per `NODE_ENV`; overridden by env variables |
| `_templates/crud/` | Hygen templates for generating full CRUD resources |

---

## Architecture

### Request flow

```mermaid
flowchart LR
  Client --> Routes
  Routes --> Middleware
  Middleware --> Controller
  Controller --> Service
  Service --> Repository
  Repository --> Prisma
  Prisma --> PostgreSQL
  Service --> Redis
  Controller --> DTO
  DTO --> Response
```

### Layer responsibilities

| Layer | Role |
|-------|------|
| **Routes** | Map URLs to controllers; attach auth, RBAC, and validation middleware |
| **Controllers** | Parse requests, call services, send standardized responses |
| **Services** | Business rules, orchestration, caching, duplicate checks |
| **Repositories** | Prisma queries, pagination, filtering, transactions |
| **DTOs** | Map Prisma models to **snake_case** JSON for all API requests and responses |
| **Validations** | Zod schemas for body, query, and params |
| **Middleware** | Auth, RBAC, logging, rate limiting, error handling |

### Implemented domains

Auth, users, roles, menus, permissions (RBAC), branches (hierarchical), states / districts / cities, file uploads, approval requests, activity logs, and custom crypto are implemented across these layers. Email and SMS are available as services (with notification logging) for application use.

---

## Configuration Files

| File | Purpose |
|------|---------|
| `tsconfig.json` | TypeScript strict mode, path aliases (`@services/*`, `@controllers/*`, etc.), output to `dist/` |
| `jest.config.js` | Jest + ts-jest; test roots in `src/`; path alias mapping; global setup in `src/tests/setup.ts` |
| `.eslintrc.js` | ESLint with TypeScript, import, and Prettier plugins; type-aware linting |
| `.prettierrc` | Code formatting: single quotes, 100 char width, semicolons, LF line endings |
| `.eslintignore` | Excludes `dist/`, `node_modules/`, `coverage/` |
| `nodemon.json` | Watches `src/` for `.ts`/`.json` changes; runs via ts-node |
| `docker-compose.yml` | PostgreSQL, Redis, Cassandra, and per-env app profiles with health checks |
| `Dockerfile` | Multi-stage: dependencies → development → test → builder → production |
| `src/application/databases/prisma/build-schema.ts` | Merges split Prisma model/enum files into `schema.prisma` |
| `src/environment/{local,development,testing,staging,uat,production}.ts` | Per-environment defaults loaded by `src/config.ts` (`NODE_ENV` must match the file name) |
| `.husky/` | Git hooks directory (pre-commit, pre-push) |

### TypeScript path aliases

```typescript
import userService from '@services/user.service';
import { logger } from '@config/logger';
import userRepository from '@repositories/user.repository';
import { MenuRoute } from '@constants/rbac.constants';
```

Aliases are defined in `tsconfig.json` and mirrored in `jest.config.js`.

---

## Environment Variables

Copy `.env.example` to the matching file for your target (`.env.local`, `.env.development`, …) or to `.env` for plain `npm run dev`.

In Docker and named `dev:*` / `start:*` scripts, `NOENV=true` skips the root `.env` requirement (Compose or `dotenv-cli` injects variables).

### Core application

| Variable | Description | Example |
|----------|-------------|---------|
| `APP_ENV` | Human-readable deploy target | `local` |
| `NODE_ENV` | Must match `src/environment/<name>.ts` (`local`, `development`, `testing`, `staging`, `uat`, `production`) | `local` |
| `PORT` | HTTP server port | `3000` |
| `API_PREFIX` | API route prefix | `/api/v1` |
| `NOENV` | Skip root `.env` file requirement (Docker / dotenv-cli scripts) | `true` |
| `X_API_KEYS` | Comma-separated API keys for service-to-service auth | `key1,key2` |
| `ENCRYPT_DECRYPT_KEY` | Base62 charset (exactly 62 unique chars) for custom crypto routes | (see `.env.example`) |
| `CORS_ORIGIN` | Allowed CORS origin(s) | `http://localhost:3000` |
| `BCRYPT_COST` | bcrypt work factor (10–15; default 12) | `12` |

### Database (Prisma / PostgreSQL)

| Variable | Description | Example |
|----------|-------------|---------|
| `DB_DRIVER` | Database driver identifier | `postgres` |
| `DB_HOST` | Database host (`postgres` in Docker, `localhost` locally) | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `DB_NAME` | Database name | `node_app` |
| `DB_USER` / `DB_USERNAME` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | `postgres123` |
| `DATABASE_URL` | Prisma connection string | `postgresql://postgres:postgres123@localhost:5432/node_app` |

### Redis

| Variable | Description | Example |
|----------|-------------|---------|
| `REDIS_ENABLED` | Enable/disable Redis | `true` |
| `REDIS_CLUSTER_ENABLED` | Use Redis cluster mode | `false` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis host port (Compose maps host `6380` → container `6379`) | `6380` |
| `REDIS_PASSWORD` | Redis password | `redispassword` |
| `REDIS_DB` | Redis database index | `0` |
| `REDIS_KEY_PREFIX` | Key prefix for namespacing | `nodeapp:` |

### Cassandra (approvals, activity logs, and dynamic forms)

| Variable | Description | Example |
|----------|-------------|---------|
| `CASSANDRA_ENABLED` | Enable Cassandra client | `true` |
| `CASSANDRA_CONTACT_POINTS` | Contact points (comma-separated) | `127.0.0.1` |
| `CASSANDRA_KEYSPACE` | Keyspace name | `node_app` |
| `CASSANDRA_LOCAL_DC` | Local datacenter | `datacenter1` |
| `CASSANDRA_PORT` | Native protocol port | `9042` |
| `CASSANDRA_REPLICATION_FACTOR` | Keyspace replication factor | `1` |

### JWT authentication

| Variable | Description | Example |
|----------|-------------|---------|
| `JWT_SECRET` | Access token signing secret (min 32 chars; required in production) | (generate with `openssl rand -base64 48`) |
| `JWT_REFRESH_SECRET` | Refresh token signing secret (distinct from access secret) | (generate separately) |
| `JWT_ACCESS_TOKEN_EXPIRY` | Access token lifetime | `15m` |
| `JWT_REFRESH_TOKEN_EXPIRY` | Refresh token lifetime | `7d` |
| `JWT_ISSUER` | Token issuer claim | `node-architecture-app` |
| `JWT_AUDIENCE` | Token audience claim | `node-architecture-users` |

### Email (SMTP)

| Variable | Description | Example |
|----------|-------------|---------|
| `EMAIL_HOST` | SMTP host | `smtp.example.com` |
| `EMAIL_PORT` | SMTP port | `587` |
| `EMAIL_SECURE` | Use TLS | `false` |
| `EMAIL_USER` / `EMAIL_PASSWORD` | SMTP credentials | — |
| `EMAIL_FROM` | Default From header | `"App <noreply@example.com>"` |
| `EMAIL_POOL` | Connection pooling | `true` |
| `COMPANY_NAME` / `SUPPORT_EMAIL` | Template branding | — |

### SMS

| Variable | Description | Example |
|----------|-------------|---------|
| `SMS_API_URL` | Provider HTTP endpoint | `https://provider.example/api` |
| `SMS_API_KEY` | Provider API key | — |
| `SMS_SENDER_ID` | Sender / header id | `TEST` |

### Logging

| Variable | Description | Default |
|----------|-------------|---------|
| `LOGGER_PROVIDER` | Logger backend | `pino` |
| `LOG_LEVEL` | Minimum log level | `debug` |
| `LOG_CONSOLE_ENABLED` | Console output | `true` |
| `LOG_FILE_ERROR_ENABLED` | Write error log file | `true` |
| `LOG_FILE_INFO_ENABLED` | Write info log file | `true` |
| `LOG_FILE_COMBINED_ENABLED` | Write combined log file | `true` |
| `LOG_EXCEPTION_ENABLED` | Log uncaught exceptions | `true` |
| `LOG_REJECTION_ENABLED` | Log unhandled rejections | `true` |
| `LOG_HTTP_ENABLED` | HTTP request logging | `true` |
| `LOG_FILE_MAX_SIZE` | Max log file size | `20m` |
| `LOG_FILE_MAX_DAYS` | Log retention | `14d` |
| `LOG_FILE_DATE_PATTERN` | Log rotation pattern | `YYYY-MM-DD` |

Logs are written to `logs/YYYY-MM-DD/` (combined, info, error).

### Monitoring & APM

| Variable | Description | Default |
|----------|-------------|---------|
| `MONITORING_ENABLED` | Enable Prometheus metrics middleware | `true` (local) |
| `NEW_RELIC_ENABLED` | Enable New Relic APM | `false` |
| `NEW_RELIC_LICENSE_KEY` | New Relic license key | — |
| `NEW_RELIC_APP_NAME` | Application name in New Relic | `node-architecture-local` |

### File storage (optional)

Configure in `src/environment/local.ts` or via AWS env vars:

| Variable | Description |
|----------|-------------|
| `AWS_REGION` | S3 region |
| `AWS_S3_BUCKET` | S3 bucket name |
| `AWS_ACCESS_KEY_ID` | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key |
| `AWS_S3_ENDPOINT` | Custom S3 endpoint (MinIO, etc.) |

Local development defaults to `./uploads` served at `/uploads`.

### Test environment

Jest sets safe defaults in `src/tests/setup.ts` (`NODE_ENV=testing`, Redis/Cassandra disabled, JWT secrets). For Docker/runtime testing, use `.env.testing` with `npm run test:env` or `npm run docker:testing`.

---

## Database Configuration

### Prisma (primary)

**Prisma** is the active ORM. The schema is split across multiple files under `src/application/databases/prisma/` and merged at build time:

```
prisma/
├── schema.base.prisma       # Generator + datasource
├── models/*.prisma          # One file per entity
├── enums/*.prisma           # Status enums
├── migrations/              # SQL migration history
├── seeders/                 # Modular seed scripts
├── build-schema.ts          # Merges files → schema.prisma
└── seed.ts                  # Seed entry point
```

**Provider:** PostgreSQL (`datasource db { provider = "postgresql" }`)

**Models:** UserMaster, BranchMaster, UserBranch, Role, Menu, RoleMenuPermission, Permission, FileMetadata, StateMaster, DistrictMaster, CityMaster, NotificationLog

Every Prisma CLI command runs `prisma:schema:build` first to assemble the final schema.

### Cassandra (approvals, activity logs, and dynamic forms)

Apache Cassandra stores the maker-checker approval engine, application **activity logs** (`activity_log_by_day`), and dynamic-form catalogs, form versions, submissions, and audit events. Primary relational data stays in PostgreSQL.

Activity events are written through [`logActivity()`](#activity-logging-logactivity) in `src/application/helpers/activity-log.helper.ts`.

Initialize / refresh Cassandra schema (including the `dynamic_*` tables):

```bash
npm run cassandra:init
```

Dynamic-form storage is Cassandra-native and does not use Mongoose or MongoDB. MongoDB Compass cannot connect to Cassandra; inspect the keyspace with `cqlsh`, for example `docker compose exec cassandra cqlsh -e "DESCRIBE TABLES IN node_app;"`.

---

## Migration & Seeder Commands

### Prisma (recommended)

```bash
# Build merged schema + run interactive dev migration
npm run prisma:migrate

# Deploy migrations in production (non-interactive)
npm run prisma:migrate:deploy

# Check migration status
npm run prisma:migrate:status

# Reset database (destructive — drops all data)
npm run prisma:migrate:reset

# Generate Prisma Client after schema changes
npm run prisma:generate

# Push schema without migration files (prototyping only)
npm run prisma:db:push

# Pull schema from existing database
npm run prisma:db:pull

# Open Prisma Studio (visual DB browser)
npm run prisma:studio

# Seed database
npm run prisma:seed
```

**Seed order** (defined in `seed.ts`):

1. Branches
2. Roles
3. Menus
4. Users
5. Role–menu permissions
6. Permissions
7. Approval policies (Cassandra)

---

## NPM Scripts Reference

All scripts from `package.json`:

### Development & build

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot reload (requires root `.env`) |
| `npm run dev:local` | Dev server using `.env.local` |
| `npm run dev:development` | Dev server using `.env.development` |
| `npm run dev:testing` | Dev server using `.env.testing` |
| `npm run dev:staging` | Dev server using `.env.staging` |
| `npm run dev:uat` | Dev server using `.env.uat` |
| `npm run dev:production` | Dev server using `.env.production` |
| `npm run dev:with-prisma-sync` | Dev server + watch Prisma model/enum files and regenerate client |
| `npm run dev:fresh` | Migrate, seed, then start `npm run dev` |
| `npm run build` | Run CI tests, then compile TypeScript to `dist/` |
| `npm run build:skip-tests` | Compile TypeScript without running tests |
| `npm run start` | Run compiled production server (`dist/server.js`) |
| `npm run start:local` … `start:production` | Start compiled server with matching `.env.<name>` |
| `npm run start:migrate` | Run Prisma migrate, then start server |
| `npm run start:fresh` | Migrate, seed, then start server |
| `npm run clean` | Remove `dist/` directory |
| `npm run prepare` | Install Husky git hooks |

### Testing

| Command | Description |
|---------|-------------|
| `npm test` | Run all Jest tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run test:unit` | Run service-layer tests |
| `npm run test:integration` | Run controller tests |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run test:ci` | CI mode: coverage + limited workers |
| `npm run test:env` | Run Jest with `.env.testing` loaded |
| `npm run test:docker` | Run CI tests inside Docker Compose |

Run unit tests by layer:

```bash
npm test -- --testPathPatterns="src/tests/unit/routes"
npm test -- --testPathPatterns="src/tests/unit/controller"
npm test -- --testPathPatterns="src/tests/unit/services"
npm test -- --testPathPatterns="src/tests/unit/repositories"
npm test -- --testPathPatterns="src/tests/unit/validations"
```

### Code quality

| Command | Description |
|---------|-------------|
| `npm run lint` | Run ESLint on `src/` |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm run format` | Format all TypeScript files with Prettier |
| `npm run format:check` | Check formatting without writing |
| `npm run validate` | Run lint + format check |

### Prisma

| Command | Description |
|---------|-------------|
| `npm run prisma:schema:build` | Merge split schema files and format |
| `npm run prisma:generate` | Build schema + generate Prisma Client |
| `npm run prisma:migrate` | Build schema + run dev migration |
| `npm run prisma:migrate:deploy` | Deploy migrations (production) |
| `npm run prisma:migrate:status` | Show migration status |
| `npm run prisma:migrate:reset` | Reset database and re-apply migrations |
| `npm run prisma:seed` | Seed database with initial data |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run prisma:db:push` | Push schema to DB without migration |
| `npm run prisma:db:pull` | Introspect DB into schema |

### Cassandra

| Command | Description |
|---------|-------------|
| `npm run cassandra:init` | Create keyspace/tables (approval store + `activity_log_by_day`) |
| `npm run migrate:approval-from-mongodb` | Optional one-time Mongo → Cassandra approval data migration |
| `npm run verify:approval-flow` | Smoke-check approval read/write against Cassandra |

### Code generation

| Command | Description |
|---------|-------------|
| `npm run generate:crud` | Scaffold a new CRUD resource (interactive) |
| `npm run generate:crud -- --name <name> --fields "<fields>"` | Scaffold non-interactively |

### Docker

| Command | Description |
|---------|-------------|
| `npm run docker:local` | Start Compose stack with **local** app profile |
| `npm run docker:development` / `docker:dev` | Start default development app service |
| `npm run docker:testing` | Start **testing** profile |
| `npm run docker:staging` | Start **staging** profile (detached) |
| `npm run docker:uat` | Start **uat** profile (detached) |
| `npm run docker:production` / `docker:prod` | Start **production** profile (detached) |
| `npm run docker:*:build` | Same as above with `--build` |
| `npm run docker:*:down` | Stop the matching stack |
| `npm run docker:logs` | Follow container logs |
| `npm run docker:clean` | Remove containers, volumes, and images |

For API-triggered module generation, start the host-side queue worker in a separate
terminal before using the module creation endpoint:

```bash
npm run module-creation:worker
```

The worker must run on the Docker host, not in a Compose container: after generating
the module it runs `docker compose build` and `docker compose up -d`, then waits for
the API to become healthy. It does not run `docker compose down`; Compose updates
affected services without explicitly stopping the entire stack first. The API
returns `202 Accepted` as soon as the job is queued, so the caller can continue
using the frontend while generation and the Compose update run in the background.
For a host-run development API without an application container, the worker stops
the health-reported API and Nodemon supervisor before Prisma client regeneration
to release the Windows query-engine file lock, then starts `npm run dev:development`
again after the build and migration.

---

## Authentication & Authorization

### Authentication flow

```mermaid
sequenceDiagram
  participant Client
  participant API
  participant AuthService
  participant Redis

  Client->>API: POST /auth/login { email, password }
  API->>AuthService: Validate credentials (bcrypt)
  AuthService-->>API: Access + refresh tokens
  API-->>Client: { accessToken, refreshToken }

  Client->>API: GET /resource (Authorization: Bearer token)
  API->>API: Verify JWT signature & expiry
  API->>Redis: Check token blacklist
  API->>API: Attach req.user { userId, email, role }
  API-->>Client: Protected resource response

  Client->>API: POST /auth/logout
  API->>Redis: Blacklist access + refresh tokens
```

### Auth endpoints

| Method | Path | Auth required | Description |
|--------|------|---------------|-------------|
| `POST` | `/auth/login` | No | Login with email/password |
| `POST` | `/auth/refresh-token` | No | Get new access token |
| `POST` | `/auth/refresh-token-rotate` | No | Rotate access + refresh tokens |
| `POST` | `/auth/verify-token` | No | Check token validity |
| `POST` | `/auth/logout` | Yes | Invalidate tokens |
| `POST` | `/auth/change-password` | Yes | Change password (invalidates existing tokens) |

### Authorization (RBAC)

Protected routes use three middleware layers:

1. **`authenticate`** — Validates JWT Bearer token, checks Redis blacklist
2. **`requirePermission(menuRoute, action)`** — Checks role–menu permission flags
3. **`attachPermissions(menuRoute)`** — Attaches permission flags to response for UI gating

**Super admin bypass:** Users with role `super_admin` bypass all permission checks.

**Permission actions:** `view`, `add`, `edit`, `delete`, `export`, `status`, `approval`

**Menu routes** (must match `menus.route` in database):

| Resource | MenuRoute constant |
|----------|-------------------|
| Users | `/admin/users` |
| Roles | `/admin/roles` |
| Permissions | `/admin/rbac-permissions` |
| Branches | `/admin/branches` |
| Menus | `/admin/menus` |
| Activity logs | `/admin/activity-logs` |
| Cities | `/admin/cities` |
| Districts | `/admin/districts` |
| States | `/admin/states` |

**Get current user permissions:**

```http
GET /api/v1/permissions/me
Authorization: Bearer <token>
```

### API key authentication

All routes under `/api/v1` require an `x-api-key` header (configured via `X_API_KEYS` in `.env`). Health checks and Swagger docs are excluded.

```http
GET /api/v1/users
x-api-key: your-api-key
Authorization: Bearer <token>
```

---

## API Documentation

### Swagger UI

Interactive documentation is available at `/api-docs`. Route files include JSDoc `@swagger` annotations that are compiled into the OpenAPI spec by `src/swagger.ts`.

Export the raw spec:

```http
GET /api-docs.json
```

### API overview

Base path: `/api/v1`

| Area | Prefix | Key operations |
|------|--------|----------------|
| Root | `/` | API version and endpoint index |
| Auth | `/auth` | Login, refresh, logout, change password |
| Users | `/users` | CRUD, active list |
| Roles | `/roles` | CRUD, active list |
| Menus | `/menus` | CRUD, tree, reorder |
| Permissions | `/permissions` | Role permissions, current user permissions |
| Branches | `/branches` | CRUD, tree, children, descendants, roots |
| States | `/states` | CRUD with pagination and search |
| Districts | `/districts` | CRUD with pagination and search |
| Cities | `/cities` | CRUD with pagination and search |
| Approvals | `/approval-requests` | Submit, list, decide maker-checker requests |
| Activity logs | `/activity-logs` | Query Cassandra activity log by day |
| Dynamic input types | `/input-types` | Manage reusable controls (admin) |
| Dynamic validations | `/validations` | Manage reusable validation definitions (admin) |
| Dynamic forms | `/forms` | Draft, publish/version, fetch configuration, and submit data |
| Custom crypto | `/custom-crypto` | Encrypt / decrypt helpers |
| Files | `/files` | Upload, download, list, presigned URLs |
| Metrics | `/metrics` | Prometheus metrics (when `MONITORING_ENABLED=true`) |

### Dynamic Form Builder API

API base: `/api/v1`. All API calls pass through the existing `X-API-Key` middleware. Input-type, validation, form administration, and submission-review endpoints also require a bearer token for `admin` or `super_admin`. Published form reads and submissions are public at the application authorization layer; an optional bearer token is recorded as `submittedBy`. Responses use the existing `{ success, message, data }` envelope, with `pagination` included in list data.

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/input-types` | List input types (all by default); supports `active`, `page`, `per_page`, `sort`, and `order` |
| POST | `/input-types` | Create an input type with a unique `code` |
| PUT | `/input-types/:id` | Update an input type; its code is immutable |
| PATCH | `/input-types/:id/status` | Set status to `active` or `inactive` |
| DELETE | `/input-types/:id` | Permanently delete the input type |
| GET | `/validations` | List validation definitions (all by default); supports pagination/sorting |
| POST | `/validations` | Create a validation with a unique `code` and `configSchema` |
| PUT | `/validations/:id` | Update a validation; its code is immutable |
| PATCH | `/validations/:id/status` | Set status to `active` or `inactive` |
| DELETE | `/validations/:id` | Permanently delete the validation |
| GET | `/forms` | Admin list with optional `status`, pagination, and sorting |
| GET | `/forms/:id` | Get a published form configuration; admins can also read drafts |
| GET | `/forms/:id?version=N` | Fetch an exact immutable published version |
| POST | `/forms` | Create a draft form |
| PUT | `/forms/:id` | Replace a draft form configuration; published forms cannot be edited |
| PATCH | `/forms/:id/status` | Set form to `active` (published/draft) or `inactive` |
| DELETE | `/forms/:id` | Permanently delete the form, versions, and submissions |
| POST | `/forms/:id/publish` | Publish the next immutable version after validating active input/validation definitions |
| POST | `/forms/:id/drafts` | Start the next draft from the latest published version |
| POST | `/forms/:id/submissions` | Validate and store `{ "data": { ... } }` against the latest published version |
| GET | `/forms/:id/submissions` | Admin list with `page`, `per_page`, `version`, `from`, and `to` filters |
| GET | `/forms/:id/submissions/:submissionId` | Admin fetch one submission |
| GET | `/submissions` | Admin cross-form submission list; optional `formId`, `version`, `from`, and `to` |
| GET | `/audit-logs` | Admin form-builder configuration audit trail; optional `entityType` + `entityId` |

`npm run cassandra:init` creates the required tables. The service stores each submitted form version and its referenced validation definitions as an immutable snapshot; each submission includes the version it was checked against. Configuration mutations are appended to Cassandra audit tables.

The supported executable validation codes are `required`, `minlength`, `maxlength`, `min`, `max`, `email`, `url`, and `pattern`; unsupported codes are rejected so a saved rule cannot be silently skipped during submission validation.

### Example authenticated request

```bash
# 1. Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{"email":"admin@example.com","password":"password123"}'

# 2. Use the access token
curl http://localhost:3000/api/v1/users \
  -H "x-api-key: your-api-key" \
  -H "Authorization: Bearer <access_token>"
```

---

## Approval Workflow

Maker-checker approvals are stored in **Apache Cassandra** (not PostgreSQL). Policies are seeded via `seedApprovalPolicies()`; entity apply/pending handlers live under `src/application/approval/`.

| Piece | Location |
|-------|----------|
| HTTP API | `/api/v1/approval-requests` (`approval.routes.ts`) |
| Orchestration | `approval-orchestrator.service.ts` |
| Apply handlers | `src/application/approval/handlers/` |
| Pending storage | `src/application/approval/pending/` |
| Schema init | `npm run cassandra:init` |
| Smoke check | `npm run verify:approval-flow` |

Hygen-generated CRUD resources register approval apply + pending-storage handlers automatically. Set `CASSANDRA_ENABLED=false` only if you do not need approvals or Cassandra activity logs.

---

## Email & SMS Notifications

Email and SMS are **library + service** pairs:

| Channel | Library (transport) | Service (orchestration + logging) |
|---------|---------------------|-----------------------------------|
| Email | `src/application/library/email/` (Nodemailer + templates) | `email.service.ts` |
| SMS | `src/application/library/sms.library.ts` | `sms.service.ts` |

Every send attempt is written to the Prisma `notification_logs` table (`PENDING` → `SENT` / `FAILED`). Configure SMTP and SMS provider settings via the environment variables above (see also `src/application/config/email` and `config/sms`).

```typescript
import emailService from '@services/email.service';
import smsService from '@services/sms.service';

await emailService.send({
  to: 'user@example.com',
  subject: 'Welcome',
  template: 'welcome', // or pass html/text
});

await smsService.send({
  to: '+10000000000',
  message: 'Your OTP is 123456',
});
```

---

## Validation Approach

Request validation uses **Zod** schemas in `src/application/validations/`. The `validateRequest` middleware parses `body`, `query`, and `params` together:

```typescript
// src/application/middleware/validateRequest.ts
export const validateRequest = (schema: ZodType) => {
  return async (req, res, next) => {
    await schema.parseAsync({ body: req.body, query: req.query, params: req.params });
    next();
  };
};
```

Validation failures return `400 Bad Request` with field-level error messages:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "body.email", "message": "Invalid email format" }
  ]
}
```

Schemas exist for: auth, user, role, menu, permission, branch, state, district, city, approval, activity-log, custom-crypto, and file-upload resources.

### API JSON naming (snake_case)

All **HTTP JSON** bodies, query parameters, and response `data` fields use **snake_case**. DTO classes in `src/application/dtos/` map Prisma camelCase fields to snake_case for the wire format.

| Area | Request example | Response example |
|------|-----------------|------------------|
| Auth | `refresh_token`, `current_password` | `access_token`, `refresh_token`, `expires_at` |
| Pagination query | `sort_by`, `sort_order`, `page`, `limit` | `pagination.total_pages` |
| Users | `role_id`, `branch_id`, `branch_ids` | `role_name`, `last_login`, `created_at` |
| Permissions | `role_id`, `menu_id` | same |
| Entities | `currency_code`, `branch_name`, `parent_id` | same |

Internal TypeScript (services, repositories, Prisma) remains camelCase. Only the API boundary uses snake_case.

---

## Error Handling

### Global error handler

`src/application/middleware/errorHandler.ts` catches all unhandled errors:

| Error type | Behavior |
|------------|----------|
| `AppError` | Returns appropriate HTTP status; logs stack only for 5xx |
| Generic `Error` | Returns 503 Service Unavailable; logs full stack |
| 404 (not found) | `notFoundHandler` returns 404 for unmatched routes |

### AppError

```typescript
// src/application/errors/AppError.ts
throw new AppError('User not found', 404);
throw new AppError('Validation failed', 400, true, JSON.stringify(errors));
```

### Standardized responses

The `attachResponseHandlers` middleware adds helper methods to `res`:

| Method | Status | Usage |
|--------|--------|-------|
| `res.sendSuccess(data, message)` | 200 | Successful GET/PUT |
| `res.sendCreated(data, message)` | 201 | Resource created |
| `res.sendBadRequest(message, errors)` | 400 | Validation errors |
| `res.sendUnauthorized(message)` | 401 | Auth failures |
| `res.sendForbidden(message)` | 403 | Permission denied |
| `res.sendNotFound(message)` | 404 | Resource not found |
| `res.sendConflict(message)` | 409 | Duplicate resource |
| `res.sendServerError(message)` | 500 | Server errors |

All responses follow `{ success, message, data?, errors? }`.

---

## Logging Configuration

Logging uses **Pino** configured in `src/application/config/logger/logger.ts`:

- **Console:** Pretty-printed via `pino-pretty` (when `LOG_CONSOLE_ENABLED=true`)
- **Files:** Daily directories under `logs/YYYY-MM-DD/` (`combined.log`, `info.log`, `error.log`)
- **HTTP logging:** `httpLoggingMiddleware` composes pino-http access logs and activity dual-write
- **Request ID:** Each request gets a unique ID via `requestIdMiddleware` for traceability

Configure via environment variables (see [Logging](#logging) section above) or defaults in `src/environment/local.ts`.

### Activity logging (`logActivity`)

Use `logActivity()` from anywhere to record an application event. It dual-writes to:

1. **Existing pino files** via `logger.info` / `logger.warn` / `logger.error` (no separate `activity.log`)
2. **Cassandra** table `activity_log_by_day` when Cassandra is enabled and connected (best-effort; failures are logged and do not throw)

#### Global HTTP request / response activity logs

When `LOG_HTTP_ENABLED=true`, `httpLoggingMiddleware` is mounted in `src/app.ts` and runs:

1. **Access logs** via `httpLogger` (pino-http)
2. **Activity logs** via `activityHttpLogger`, which calls `logActivity` for every request:

| Action | When | Notes |
|--------|------|--------|
| `HTTP_REQUEST` | Response finished | Method, URL, query, sanitized body, IP, user-agent — snapshotted **after** route decrypt |
| `HTTP_RESPONSE` | Response finished | Status, duration, actor id (if authenticated), sanitized **plaintext** body (before encrypt when used) |

Sensitive fields (`password`, tokens, etc.) are redacted; payloads are truncated around 4KB. Paths like `/health` and `/favicon.ico` are skipped.

Middleware: `src/application/middleware/http-logging.middleware.ts`

```typescript
import { logActivity } from '@helpers/activity-log.helper';

await logActivity({
  action: 'USER_LOGIN',
  module: 'auth',
  actorId: 12,
  entityType: 'USER',
  entityId: 12,
  message: 'User logged in',           // string
  data: { ip: '1.2.3.4' },             // optional JSON object
  level: 'info',                       // optional: 'info' | 'warn' | 'error' (default 'info')
});

// Fire-and-forget is fine in request handlers:
void logActivity({ action: 'EXPORT_STARTED', message: 'Excel export queued', data: { jobId: 9 } });
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `action` | `string` | yes | Event name (e.g. `USER_LOGIN`, `BRANCH_UPDATE`) |
| `message` | `string` | yes | Human-readable text written to pino and Cassandra |
| `data` | `object` | no | Structured JSON details (stored as JSON text in Cassandra) |
| `module` | `string` | no | Source module (e.g. `auth`, `menu`) |
| `entityType` / `entityId` | `string` / `number` | no | Related entity |
| `actorId` | `number` | no | Acting user id |
| `level` | `info` \| `warn` \| `error` | no | Selects which pino stream/files receive the log |

| `level` | Pino files (when enabled) |
|---------|---------------------------|
| `info` | `info.log`, `combined.log` |
| `warn` | `info.log`, `combined.log` |
| `error` | `error.log`, `combined.log` |

Ensure the Cassandra table exists after pulling schema changes:

```bash
npm run cassandra:init
```

Helper: `src/application/helpers/activity-log.helper.ts`  
Schema: `src/application/databases/cassandra/schema.cql` (`activity_log_by_day`)

---

## File Storage

Supports **local filesystem** (default for development) and **AWS S3** (production).

| Mode | Config | Upload path | Public URL |
|------|--------|-------------|------------|
| Local | `storage.type: 'local'` | `./uploads/` | `/uploads/<filename>` |
| S3 | `storage.type: 's3'` | S3 bucket | Presigned or public URL |

File metadata is stored in the `file_metadata` Prisma table. The file upload service supports single upload, multi-upload, presigned upload URLs, and download URLs.

---

## Redis

Redis is used for:

- **Caching** — RBAC permission maps, file lists, and other hot paths
- **Token blacklist** — Invalidated JWT tokens on logout/password change
- **Session data** — Optional session storage

Disable Redis entirely:

```env
REDIS_ENABLED=false
```

### Docker Redis

```bash
docker compose up redis -d
docker exec -it node-mvc-redis redis-cli -a redispassword
# Host port defaults to 6380 (see REDIS_PORT in .env.example)
```

Configuration: `docker/redis/` (`redis.conf`, custom Dockerfile).

---

## Monitoring & APM

### Prometheus metrics

When `MONITORING_ENABLED=true`, the app exposes Prometheus metrics at:

```
GET /api/v1/metrics
```

Optional Prometheus + Grafana stack configs are in `monitoring/` (commented out in `docker-compose.yml`).

### New Relic APM

Enable with:

```env
NEW_RELIC_ENABLED=true
NEW_RELIC_LICENSE_KEY=your-key
NEW_RELIC_APP_NAME=node-architecture
```

New Relic is loaded before all other modules in `src/app.ts` when enabled.

### Health checks

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Server uptime, memory, DB and Redis status |
| `GET /health/migrations` | Prisma migration health and stats |

---

## Testing

Tests live in `src/tests/`:

```
tests/
├── unit/
│   ├── routes/          # Route wiring (Supertest + mocked controllers)
│   ├── controller/      # Controller logic (mocked services)
│   ├── services/        # Service logic (mocked repositories)
│   ├── repositories/    # Repository logic (mocked Prisma)
│   └── validations/     # Zod schema validation tests
├── e2e/                 # Full HTTP flow tests
├── helpers/             # mockRequest, mockResponse, validation helpers
├── mocks/               # Prisma and logger mocks
└── setup.ts             # Global Jest config, env defaults, cleanup
```

### Running tests

```bash
npm test                          # All tests
npm run test:coverage             # With HTML report in coverage/
npm run test:watch                # Watch mode
npm run test:e2e                  # End-to-end only
npm run test:ci                   # CI pipeline (used by prebuild)
```

### Test environment

- Jest uses `src/tests/setup.ts` defaults (`NODE_ENV=testing`, Redis/Cassandra off)
- Optionally load `.env.testing` via `npm run test:env`
- For e2e tests, use a separate test database when hitting a real DB

### Coverage thresholds

`jest.config.js` enforces 70% global coverage for branches, functions, lines, and statements.

---

## Code Generation (Hygen)

Use Hygen templates in `_templates/crud/new/` to scaffold a full CRUD resource aligned with the project architecture (Prisma, repository, service, controller, routes, validation, DTO, and route tests).

### Quick example

Scaffold a **Product** master resource:

```bash
npm run generate:crud -- --name product-master --fields "name:string,code:string,description:string"
```

Then apply the database changes:

```bash
npm run prisma:migrate    # name the migration, e.g. add_product_master
npm run prisma:generate
```

### Interactive mode

Run without arguments to answer prompts:

```bash
npm run generate:crud
```

You will be asked for:

- **Resource name** — use kebab-case with a `-master` suffix (e.g. `product-master`, `supplier-master`)
- **Fields** — comma-separated list of `field_name:type` pairs

### Field types

| Type | Prisma | Example |
|------|--------|---------|
| `string` | `String` | `name:string` |
| `number` | `Int` | `parent_id:number` |
| `boolean` | `Boolean` | `is_default:boolean` |
| `date` | `DateTime` | `published_at:date` |

Use **snake_case** for API/DB field names. The generator maps them to Prisma camelCase (e.g. `currency_code` → `currencyCode`).

**Pass only business/API fields in `--fields`.** These are added automatically — do **not** include them:

| Auto field | Notes |
|------------|--------|
| `status` | `ACTIVE` / `INACTIVE` enum (not `boolean`) |
| `created_by` / `updated_by` | Actor audit columns + `UserMaster` relations |
| `created_at` / `updated_at` | Timestamp columns |

**Correct examples:**

```bash
# Simple entity (name + email only)
npm run generate:crud -- --name Category --fields "name:string,email:string"

# Or with hygen directly
npx hygen crud new --name Category --fields "name:string,email:string"

# Master resource with more fields
npm run generate:crud -- --name supplier-master --fields "name:string,code:string,address:string,contact_email:string"
```

**Incorrect** (auto fields must not be passed; `status` is not boolean):

```bash
# ❌ Do not do this
npx hygen crud new --name Category --fields "name:string,email:string,status:boolean,created_by:number,updated_by:number,created_at:number,updated_at:number"
```

### Naming conventions

For `--name product-master`:

| Item | Value |
|------|-------|
| Prisma model | `ProductMaster` |
| API route prefix | `/api/v1/products` |
| RBAC menu route | `MenuRoute.PRODUCTS` → `/admin/products` |
| Service file | `product-master.service.ts` |
| Repository file | `product.repository.ts` |
| Controller file | `product-master.controller.ts` |
| Routes file | `product-master.routes.ts` |
| Validation file | `product-master.schema.ts` |

### Generated files

| Output | Path |
|--------|------|
| Prisma model | `src/application/databases/prisma/models/<name>.prisma` |
| Prisma enum | `src/application/databases/prisma/enums/<entity>-status.prisma` |
| Repository | `src/application/repositories/<entity>.repository.ts` |
| Service | `src/application/services/<name>.service.ts` |
| Controller | `src/application/controllers/<name>.controller.ts` |
| Routes | `src/application/routes/<name>.routes.ts` |
| Validation | `src/application/validations/<name>.schema.ts` |
| DTO | `src/application/dtos/<entity>.dto.ts` |
| Approval apply handler | `src/application/approval/handlers/<entity>-approval-apply.handler.ts` |
| Pending storage handler | `src/application/approval/pending/<entity>-pending-storage.handler.ts` |
| Route test | `src/tests/unit/routes/<name>.routes.test.ts` |

**Auto-injected registrations** (via `// HYGEN_*` markers):

- `src/application/routes/index.ts` — import, mount path, API endpoint list
- `src/application/constants/rbac.constants.ts` — `MenuRoute` entry
- `src/application/repositories/index.ts` — repository export
- `src/application/approval/pending/entity-pending-storage.registry.ts` — pending-storage handler
- `src/application/databases/prisma/seeders/menus.seeder.ts` — RBAC menu row
- `src/application/databases/prisma/seeders/approval-policies.seeder.ts` — maker-checker policy

### Post-generation checklist

After running the generator, complete these manual steps:

1. **UserMaster relations** — added automatically by the generator into `user-master.prisma` (via `// HYGEN_USER_RELATIONS`). If you add a model manually, add reverse relations like:

   ```prisma
   createdProducts ProductMaster[] @relation("product_master_created_by")
   updatedProducts ProductMaster[] @relation("product_master_updated_by")
   ```

2. **Run migrations**

   ```bash
   npm run prisma:migrate
   npm run prisma:generate
   ```

3. **Seed and verify**

   ```bash
   npm run prisma:seed
   npm run dev
   ```

4. **Swagger** — new endpoints appear under `/api-docs` after the server restarts.

### Generated API endpoints

For `product-master`, the following routes are registered under `/api/v1/products`:

| Method | Path | Action |
|--------|------|--------|
| `GET` | `/` | List with pagination, search, sort |
| `GET` | `/:id` | Get by ID |
| `POST` | `/` | Create |
| `PUT` | `/:id` | Update |
| `DELETE` | `/:id` | Soft delete (status → inactive) |

All routes use JWT auth, RBAC (`requirePermission`), and Zod validation unless you customize the generated route file.

### Tips

- Use names like `product-master` or `supplier-master` — avoid hyphens in the entity segment (e.g. prefer `product-master` over `test-item-master`). Plain names like `Category` also work.
- Fields `created_by`, `updated_by`, `created_at`, `updated_at`, and `status` are added automatically; do not pass them in `--fields`.
- Do not type `status` as `boolean` or `string` in `--fields` — the generator always creates a dedicated `*Status` Prisma enum (`active` / `inactive`).
- Approval apply handlers write through the orchestrator’s DB transaction client (`tx`); they must not use the global Prisma client for mutations.
- If a field name contains `code`, the generator adds duplicate-check logic (`isCodeExists`).
- If a field is named `name`, the generator adds `isNameExists` duplicate checks.
- Customize business logic in the generated service and controller after scaffolding.

---

## Docker Setup

### Development stack

Starts PostgreSQL, Redis, Cassandra, and the Node app with hot reload:

```bash
npm run docker:dev
# or with rebuild:
npm run docker:dev:build
```

Per-environment app profiles (each loads the matching `.env.*`):

```bash
npm run docker:local
npm run docker:testing
npm run docker:staging
npm run docker:uat
npm run docker:prod:build
```

### Services (docker-compose.yml)

| Service | Container | Host port (default) | Description |
|---------|-----------|---------------------|-------------|
| `postgres` | `node-mvc-postgres` | 5432 | Primary database |
| `redis` | `node-mvc-redis` | 6380 → 6379 | Cache & token blacklist |
| `cassandra` | `node-mvc-cassandra` | 9042 | Approval + activity log store |
| `app-development` | `node-mvc-app-development` | 3000 | Default development app |
| `app-local` / `app-testing` / … | `node-mvc-app-<env>` | 3000 (testing: 3001) | Profile-gated app services |

> **Note:** MySQL service is commented out in Compose. PostgreSQL is the primary relational DB; Cassandra holds the approval engine and activity logs.

### Useful Docker commands

```bash
npm run docker:logs          # Follow all container logs
npm run docker:dev:down        # Stop development stack
npm run docker:clean           # Remove containers, volumes, images
npm run test:docker            # Run CI tests inside Docker
```

### Dockerfile stages

| Stage | Purpose |
|-------|---------|
| `base` | Node 24 Alpine base image |
| `dependencies` | Install all npm dependencies |
| `development` | Dev server with source mount |
| `test` | Lint + test runner |
| `builder` | TypeScript compilation |
| `production` | Minimal runtime image (non-root user) |

Environment in Docker: set `NOENV=true` and pass variables via Compose `env_file` / `environment` blocks.

---

## Deployment

### Production build

```bash
npm run build          # Runs tests + compiles to dist/
npm run start          # Start compiled server
```

Or with database setup:

```bash
npm run start:fresh    # Migrate + seed + start
```

### Recommended production checklist

1. Set `NODE_ENV=production` and configure `src/environment/production.ts` defaults (or use `.env.production` + `npm run start:production`)
2. Set strong, distinct `JWT_SECRET` and `JWT_REFRESH_SECRET` values (min 32 characters)
3. Configure `DATABASE_URL` for your PostgreSQL instance
4. Set `REDIS_ENABLED=true` with a managed Redis instance
5. Configure Cassandra (`CASSANDRA_*`) if approvals / activity logs are required; run `npm run cassandra:init`
6. Run `npm run prisma:migrate:deploy` (not `prisma:migrate`)
7. Run `npm run prisma:seed` if initial data is needed
8. Configure SMTP (`EMAIL_*`) and SMS (`SMS_*`) if notifications are used
9. Set `MONITORING_ENABLED=true` and configure Prometheus scraping
10. Optionally enable New Relic with `NEW_RELIC_ENABLED=true`
11. Configure S3 storage for file uploads
12. Restrict CORS origins to your frontend domain(s)
13. Use a process manager (PM2, systemd) or container orchestrator

### Graceful shutdown

The server handles `SIGTERM` and `SIGINT` via `gracefulShutdown()` which closes database and Redis connections cleanly.

---

## Coding Standards

### TypeScript

- Strict mode enabled (`strict: true` in `tsconfig.json`)
- Path aliases for all application layers (`@services/*`, `@controllers/*`, etc.)
- Unused locals/parameters flagged by compiler

### ESLint

```bash
npm run lint          # Check
npm run lint:fix      # Auto-fix
```

Key rules: no floating promises, prefer `const`, strict equality, Prettier integration.

### Prettier

```bash
npm run format        # Format all files
npm run format:check  # CI check
```

Settings: single quotes, 100-char width, 2-space indent, trailing commas (ES5).

### Git hooks (Husky)

Husky is configured via `npm run prepare`. Hook scripts live in `.husky/` (pre-commit, pre-push). Configure hook commands in those files as needed.

### Layer conventions

| Convention | Rule |
|------------|------|
| File naming | kebab-case with layer suffix (e.g. `user.service.ts`, `state-master.controller.ts`) |
| API field names | snake_case in requests/responses |
| Prisma fields | camelCase with `@map("snake_case")` |
| Services | Singleton instances exported as default |
| Repositories | Extend `BaseRepository<T>` where applicable |
| Controllers | Thin — delegate to services, use DTOs for responses |
| Errors | Throw `AppError` for operational errors in services |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make changes following the coding standards above
4. Run quality checks:

   ```bash
   npm run validate
   npm test
   ```

5. Commit with a clear message describing the **why**
6. Push and open a Pull Request against the main branch

### Adding a new CRUD resource

Use the Hygen generator (see [Code Generation](#code-generation-hygen)) rather than creating files manually.

### Adding a new API endpoint

1. Add/update Zod schema in `validations/`
2. Add service method in `services/`
3. Add controller handler in `controllers/`
4. Register route in `routes/` with appropriate middleware
5. Add Swagger JSDoc annotations
6. Add unit tests in `src/tests/unit/`

---

## Troubleshooting

### Port already in use

```
Error: Port 3000 is already in use
```

**Windows:**

```powershell
netstat -ano | findstr :3000
taskkill /PID <pid> /F
```

**Linux/macOS:**

```bash
lsof -i :3000
kill -9 <pid>
```

### Database connection failed

- Verify PostgreSQL is running and `DATABASE_URL` is correct
- In Docker: use `DB_HOST=postgres` (service name), not `localhost`
- Locally: use `DB_HOST=localhost` and `DB_PORT=5432`
- Run `npm run prisma:migrate:status` to check migration state

### Prisma schema out of sync

```bash
npm run prisma:schema:build
npm run prisma:generate
npm run prisma:migrate
```

### Redis connection errors

- Set `REDIS_ENABLED=false` to disable Redis entirely
- Verify `REDIS_HOST`, `REDIS_PORT`, and `REDIS_PASSWORD`
- In Docker: use `REDIS_HOST=redis`

### Tests failing

```bash
npm test -- --verbose                    # Detailed output
npm test -- --testPathPatterns="failing-test-file"
```

Ensure test env vars are set (see `src/tests/setup.ts` and optionally `.env.testing`).

### Build fails on tests

`npm run build` runs `test:ci` first (via `prebuild`). Fix failing tests or use `npm run build:skip-tests` for emergency builds only.

### Missing env file

```
Please create env file .env at ...
```

Either copy the example to `.env` for `npm run dev`, or use a named file with the matching script:

```bash
cp .env.example .env.local
npm run dev:local
```

Fill in required values (especially `JWT_SECRET` and `JWT_REFRESH_SECRET`).

### API returns 401 on all routes

Ensure you send both headers:

```http
x-api-key: <your-key-from-X_API_KEYS>
Authorization: Bearer <jwt-token>
```

---

## Security

- **Helmet** — Security HTTP headers
- **CORS** — Configurable origin
- **Rate limiting** — 100 requests/minute per IP
- **Speed limiting** — Progressive delay after 50 requests/15 min
- **Bcrypt** — Password hashing (10 salt rounds)
- **JWT** — Access + refresh tokens with rotation and Redis blacklist
- **RBAC** — Database-driven role–menu permissions
- **Zod** — Input validation on all endpoints
- **Prisma** — Parameterized queries (SQL injection protection)
- **API key** — `x-api-key` header required on `/api/v1/*` routes
- **Non-root Docker user** — Production container runs as `nodejs` user

---

## License

ISC

---

## Links

- [GitHub Repository](https://github.com/Vinoddhakad18/node-architecture)
- [Issues](https://github.com/Vinoddhakad18/node-architecture/issues)
