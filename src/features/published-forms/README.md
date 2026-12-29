# Published runtime forms

Public forms are available at `/forms/:formId`; an optional `?version=N` loads a specific published version. For example, `/forms/contact-request?version=2`.

The browser calls only the same-origin API proxy path. Configure `VITE_PUBLISHED_FORM_API_BASE_PATH` as a path such as `/api/v1`; do not set it to a backend origin. The default is `/api/v1`. `VITE_API_BASE_URL` is likewise set to `/api/v1` for the application's other API clients.

## API proxy and key handling

`X-API-Key` is injected by the server-side proxy, never by browser code. For Vite development, set `API_UPSTREAM` (default `http://localhost:3000`) and `X_API_KEYS` in the server environment before starting Vite. These variables are loaded by `vite.config.ts`, not exposed as `VITE_*` variables. For Docker/Nginx, set runtime `API_UPSTREAM` and `X_API_KEYS` on the web container. Never pass the API key as a Docker build arg or commit it to `.env.example`.

The proxy forwards `Authorization` when an admin operation needs it, but the public form API client intentionally sends no bearer token. Published reads and submissions use the backend API-key check only.

Development:

```sh
$env:API_UPSTREAM = 'http://localhost:3000'
$env:X_API_KEYS = '<development key>'
npm run dev
```

Open `/forms/<published-form-id>`. For deployed builds, configure the runtime proxy variables and browse to the same route. The published-form API client expects `{ success, message, data }` envelopes and does not send secrets from the browser.
