# Plant Shop

An online plant shop with three parts:

| Folder       | What it is                                     | Default URL           |
| ------------ | ---------------------------------------------- | --------------------- |
| `apps/api`   | REST API (Express 5, MongoDB/Mongoose, Stripe) | http://localhost:4000 |
| `apps/web`   | Customer storefront (React 19 + Vite)          | http://localhost:5173 |
| `apps/admin` | Admin panel (React 19 + Vite)                  | http://localhost:5174 |

## Requirements

- Node.js 20 or newer (see `.nvmrc`)
- A MongoDB database (e.g. MongoDB Atlas)
- A Stripe account in **test mode**

## Setup

```bash
# 1. Install dependencies for all apps (npm workspaces: one install at the root)
npm install

# 2. Create env files from the examples and fill them in
cp apps/api/.env.example  apps/api/.env
cp apps/web/.env.example apps/web/.env
cp apps/admin/.env.example    apps/admin/.env
```

The API refuses to start if `MONGO_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY` or `LKR_PER_USD` is missing,
or if `JWT_SECRET` is shorter than 32 characters.

```bash
# 3. Load the 32 starter plants (only if the database has no plants yet)
npm run seed -w @haritha/api
```

### Creating an admin

The admin panel only accepts accounts with the `admin` role:

1. Register an account in the storefront.
2. Promote it: `npm run make-admin -w @haritha/api -- you@example.com`
3. Sign in to the admin panel with that account.

## Running locally

Run each in its own terminal:

```bash
npm run dev:api     # API with auto-reload
npm run dev:web     # storefront
npm run dev:admin   # admin panel
```

## Scripts

| Command                                   | Does                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------- |
| `npm run lint`                            | ESLint on all three apps                                                            |
| `npm test`                                | Tests for every app (in-memory MongoDB, Stripe mocked; first run downloads MongoDB) |
| `npm run build`                           | Production build of both frontends                                                  |
| `npm run format:check` / `npm run format` | Check / apply Prettier formatting                                                   |

## Notes

- Uploaded product images are saved to `apps/api/uploads/` and are **not** stored in git.
- Never commit `.env` files. Only the `.env.example` files are tracked.

## How login works

- **Access token:** a 15-minute JWT, kept in browser memory and sent as `Authorization: Bearer <token>`.
- **Refresh token:** a random 30-day token in an `httpOnly` cookie, rotated on every use and stored
  only as a hash. The storefront (`haritha_rt`) and admin panel (`haritha_admin_rt`) use separate cookies.
- Admin routes (adding/removing plants, listing orders, changing order status) require the `admin` role.
- Login and registration are rate-limited (20 attempts per 15 minutes per IP).
- In production, if the frontend and API are on **different domains**, set `COOKIE_SAMESITE=none`
  (requires HTTPS) and list the frontend URLs in `CORS_ORIGINS`.

## Known limitations

- **Payment confirmation is not verified server-side yet:** `/api/order/verify` trusts the redirect URL.
  Use Stripe test mode only until a Stripe webhook replaces it.
