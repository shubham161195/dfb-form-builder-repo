# Admin Form Builder

## Feature modules

- `dashboard/`: configuration overview and navigation shortcuts.
- `input-types/`: input-type catalogue and editor.
- `validations/`: validation catalogue and editor.
- `forms/`: form listing, builder, preview, JSON generation, and publishing controls.
- `submissions/`: submission listing.
- `audit-logs/`: configuration activity history.
- `shared/`: module navigation shell and presentational primitives.
- `api/`: REST resource client built on the application's authenticated `BaseService`.
- `hooks/`: TanStack Query resource keys, queries, mutations, and cache invalidation.
- `types.ts` and `formSchema.ts`: shared domain contracts and generated JSON serialization.

## API integration boundary

Admin pages fetch their data from the backend and send create/update/status changes through API mutations. No admin form-builder values are seeded, read from, or written to browser local storage. Query cache is transient client cache only; the backend remains the source of truth.

The API client currently assumes conventional resource routes: `GET/POST /input-types`, `PUT/PATCH /input-types/:id`, `GET/POST /validations`, `PUT/PATCH /validations/:id`, `GET/POST /forms`, `PUT /forms/:id`, `PATCH /forms/:id/status`, `GET /submissions`, and `GET /audit-logs`. Align `api/adminFormBuilderApi.ts` and `constants/apiEndpoints.ts` if the backend uses different routes or payloads. API credentials and admin bearer authentication flow through the existing same-origin proxy and authenticated `BaseService`; no secret is stored in frontend state.

## CSV catalog import/export

The Input Types and Validation Rules catalogues support downloading a CSV demo template, exporting the currently loaded catalogue, and importing new entries from CSV. Imports create records through the authenticated API one row at a time; invalid rows are reported by CSV line number while valid rows continue. CSV headers are case-insensitive:

- Input types: `name,code,description,icon,supportedAttributes,status`
- Validations: `name,code,dataType,parameterSchema,defaultMessage,applicableInputTypes,status`

Use `|` between supported attributes and applicable input type codes. `parameterSchema` must be a JSON object. Status may be `active` or `inactive` and defaults to `active` when blank. Import does not overwrite or delete existing records. Duplicate codes are compared case-insensitively against the loaded catalogue and earlier rows in the same CSV; duplicate rows are skipped and reported with their row number. Backend duplicate/conflict responses are also reported as duplicate errors, covering races and stale catalogue data.
