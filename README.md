# CarLog client website

The customer website of CarLog | سجل المركبة: React + Vite + TypeScript + Redux Toolkit, Arabic RTL.
Components come from `@carlog/ui-package` (`../package`).

## Run in development

1. Start the Client API (http://localhost:5210) with its SQL Server and Mailpit. From `backend/`:
   copy `.env.example` to `.env` and set `CARLOG_SQL_SA_PASSWORD`, `docker compose up -d`,
   set the user secrets of `CarLog.Client.Api`, `dotnet ef database update`,
   then `dotnet run --project src/CarLog.Client.Api`.
2. Build the component package once (and again after it changes):

   ```bash
   cd ../package && npm install && npm run build
   ```

3. Start the website:

   ```bash
   npm install
   npm run dev
   ```

   Open http://localhost:5173. Vite forwards `/api` to http://localhost:5210, so no CORS is needed.
   Another API address: `API_PROXY_TARGET=http://localhost:5299 npm run dev`.

Confirmation and reset codes arrive in Mailpit: http://localhost:8025.

## Run with Docker

```bash
docker compose up --build
```

Open http://localhost:8080. nginx forwards `/api` to `API_UPSTREAM` (default: the API on the host, port 5210).

## Checks

```bash
npm run lint
npm run build
```

## Pages

| Route | Page | Requirement |
|---|---|---|
| `/register` | Create account | FR-1 |
| `/confirm-email` | Confirm email | FR-2 |
| `/login` | Sign in | FR-3 |
| `/reset-password`, `/reset-password/code` | Forgot password | FR-7 |
| `/account` | Account home: welcome line (dashboard later) | FR-13 |
| `/account/profile` | Profile (+ sign out in the account menu) | FR-5, FR-4 |
| `/account/profile/edit` | Edit details | FR-6 |
| `/terms`, `/privacy` | Terms and Privacy (public) | D-23 |

Session (decision A4): the refresh token is an HttpOnly cookie set by the API; the access token stays in memory only, kept by `src/shared/session/sessionTokens.ts`. A page load renews the session through the cookie.
