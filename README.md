# Haritha Eco Plants

An online plant shop: a customer storefront, an admin panel and the API behind them, in one
npm workspaces monorepo.

| Folder            | What it is                                                     | Dev URL               |
| ----------------- | -------------------------------------------------------------- | --------------------- |
| `apps/api`        | REST API: Express 5, MongoDB/Mongoose, Stripe (TypeScript)     | http://localhost:4000 |
| `apps/web`        | Customer storefront: React 19 + Vite                           | http://localhost:5173 |
| `apps/admin`      | Admin panel: React 19 + Vite                                   | http://localhost:5174 |
| `packages/shared` | Validation schemas (zod), types and constants used by all apps | n/a                   |
| `packages/config` | Shared TypeScript and ESLint configuration                     | n/a                   |

## Requirements

- Node.js 20 or newer (see `.nvmrc`)
- A MongoDB database (e.g. MongoDB Atlas)
- A Stripe account in **test mode**

## Setup

```bash
# 1. Install everything (one install at the root for all apps and packages)
npm install

# 2. Create the env files from the examples and fill them in
cp apps/api/.env.example   apps/api/.env
cp apps/web/.env.example   apps/web/.env
cp apps/admin/.env.example apps/admin/.env

# 3. Load the 32 starter plants (only if the database has no plants yet)
npm run seed -w @haritha/api
```

The API refuses to start if `MONGO_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY` or `LKR_PER_USD` is
missing, or if `JWT_SECRET` is shorter than 32 characters. Every variable is explained in
`apps/api/.env.example`.

### Creating an admin

The admin panel only accepts accounts with the `admin` role:

1. Register an account in the storefront.
2. Promote it: `npm run make-admin -w @haritha/api -- you@example.com`
3. Sign in to the admin panel with that account.

## Running locally

```bash
npm run dev          # all three at once, output labelled [api] [web] [admin]; Ctrl+C stops all
```

Or one per terminal:

```bash
npm run dev:api     # API, restarts on changes
npm run dev:web     # storefront
npm run dev:admin   # admin panel
```

`npm start` is different: it only starts the **built** API (production). See [Deploying](#deploying).

The dev ports are fixed: the API only accepts browser calls from the origins in `CORS_ORIGINS`.

## Scripts (run at the root)

| Command                                   | Does                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------- |
| `npm run lint`                            | ESLint in every workspace                                             |
| `npm run typecheck`                       | TypeScript check in every workspace                                   |
| `npm test`                                | API tests (Stripe is mocked; see [Tests](#tests) for the database)    |
| `npm run build`                           | Production builds: API to `apps/api/dist`, frontends to `apps/*/dist` |
| `npm start`                               | Starts the built API (`node dist/server.js`)                          |
| `npm run format:check` / `npm run format` | Check / apply Prettier formatting                                     |

Database scripts, run with `-w @haritha/api` (for example `npm run backup -w @haritha/api`):

| Command                              | Does                                                                  |
| ------------------------------------ | --------------------------------------------------------------------- |
| `seed` (`-- --reset` to replace)     | Loads the starter plants                                              |
| `make-admin -- <email>`              | Gives an account the admin role                                       |
| `backup`                             | Saves every collection and the uploaded images to `apps/api/backups/` |
| `restore -- <folder> --confirm <db>` | Puts a backup back (replaces the collections it contains)             |
| `migrate`                            | Dry run: shows what the data migration would change                   |
| `migrate -- --apply --confirm <db>`  | Updates existing documents to the current data model                  |

Add `--test-db` to `backup`, `restore` or `migrate` to use `TEST_MONGO_URI` instead of `MONGO_URI`;
there `--confirm` is not needed. Backups contain customer data and are ignored by git.

## Tests

`npm test` runs the API tests against a throwaway database:

- If `TEST_MONGO_URI` is set in `apps/api/.env`, that database is used. Its name must end in
  `_test`, because every collection is wiped between tests.
- Otherwise an in-memory MongoDB is started (the first run downloads it, about 900 MB).

CI (GitHub Actions, `.github/workflows/ci.yml`) runs format check, lint, typecheck, tests, builds
and a production dependency audit on every pull request and every push to `master`. Dependabot
opens weekly update pull requests.

## API

- All JSON routes are under **`/api/v1`** (`/api/v1/plant`, `/user`, `/cart`, `/order`,
  `/category`, `/settings`). Uploaded images are served from `/images/<file>`.
- **Health checks:** `GET /healthz` answers while the process runs; `GET /readyz` answers 200 only
  while the database is connected (503 otherwise, and during shutdown). Point the host's health
  check at `/readyz`.
- **Logs:** one JSON line per request in production (readable output in development). Every
  response carries an `X-Request-Id` header; the same id is on the log lines, so a failing request
  can be found in the logs. Tokens and cookies are never logged. Level: `LOG_LEVEL`.
- **Shutdown:** on `SIGTERM`/`SIGINT` the API stops taking new connections, finishes requests in
  progress (up to 10 seconds) and closes the database connection.

Code layout (`apps/api/src`): `core/` holds environment, database, logging, errors and middleware;
`modules/<area>/` holds each feature's model, service (logic), controller (HTTP) and routes;
`migrations/` holds the data migrations.

## Deploying

```bash
npm ci
npm run build
NODE_ENV=production npm start
```

- The API reads its settings from environment variables (see `apps/api/.env.example`). Set
  `NODE_ENV=production`, `FRONTEND_URL`, `CORS_ORIGINS` and, behind a proxy, `TRUST_PROXY`.
- The frontends are static files in `apps/web/dist` and `apps/admin/dist`. `VITE_API_URL` is read
  **at build time**, so set it before `npm run build`.
- If the frontends and the API are on **different sites**, set `COOKIE_SAMESITE=none` (needs
  HTTPS).
- Uploaded images are written to `apps/api/uploads/`. Use a persistent disk, or they are lost on
  each deploy.
- After deploying a version that changes the data model: run `backup`, then
  `migrate -- --apply --confirm <db>`.

## How login works

- **Access token:** a 15-minute JWT, kept in browser memory and sent as
  `Authorization: Bearer <token>`.
- **Refresh token:** a random 30-day token in an `httpOnly` cookie (path `/api/v1/user`), rotated on
  every use and stored only as a hash. The storefront (`haritha_rt`) and admin panel
  (`haritha_admin_rt`) use separate cookies.
- Admin routes (adding/removing plants, listing orders, changing order status) require the `admin`
  role.
- Login and registration are rate-limited (20 attempts per 15 minutes per IP).

## Known limitations

- **Payment confirmation is not verified server-side yet:** `/api/v1/order/verify` trusts the
  redirect URL. Use Stripe test mode only until a Stripe webhook replaces it.
- Stripe charges in USD: prices are in LKR and converted with `LKR_PER_USD`, which has to be
  updated by hand.
- Plant stock is stored but not enforced yet (`stock: null` means not tracked).
