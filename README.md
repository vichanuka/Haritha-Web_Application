# Plant Shop

An online plant shop with three parts:

| Folder | What it is | Default URL |
|---|---|---|
| `myweb/backend` | REST API (Express 5, MongoDB/Mongoose, Stripe) | http://localhost:4000 |
| `myweb/frontend` | Customer storefront (React 19 + Vite) | http://localhost:5173 |
| `myweb/admin` | Admin panel (React 19 + Vite) | http://localhost:5174 |

## Requirements

- Node.js 20 or newer (see `.nvmrc`)
- A MongoDB database (e.g. MongoDB Atlas)
- A Stripe account in **test mode**

## Setup

```bash
# 1. Install dependencies for the root and all three apps
npm run install:all

# 2. Create env files from the examples and fill them in
cp myweb/backend/.env.example  myweb/backend/.env
cp myweb/frontend/.env.example myweb/frontend/.env
cp myweb/admin/.env.example    myweb/admin/.env
```

The API refuses to start if `MONGO_URI`, `JWT_SECRET` or `STRIPE_SECRET_KEY` is missing,
or if `JWT_SECRET` is shorter than 32 characters.

## Running locally

Run each in its own terminal:

```bash
npm run dev:api     # API with auto-reload
npm run dev:web     # storefront
npm run dev:admin   # admin panel
```

## Scripts

| Command | Does |
|---|---|
| `npm run lint` | ESLint on all three apps |
| `npm run build` | Production build of both frontends |
| `npm run format:check` / `npm run format` | Check / apply Prettier formatting |

## Notes

- Uploaded product images are saved to `myweb/backend/uploads/` and are **not** stored in git.
- Never commit `.env` files. Only the `.env.example` files are tracked.
- **Not production-ready yet:** admin routes are unauthenticated and payment confirmation is
  not verified server-side. Use Stripe test mode only until these are fixed.
