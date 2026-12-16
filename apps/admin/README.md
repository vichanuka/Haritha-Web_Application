# @haritha/admin: admin panel

Add and remove plants, and manage orders. Only accounts with the `admin` role can sign in.
React 19 + Vite.

```bash
npm run dev:admin        # from the repository root, http://localhost:5174
npm run build -w @haritha/admin
```

- `VITE_API_URL` (in `.env`, see `.env.example`) is the API's base URL. It is read at build time.
- All API calls go through `src/lib/api.ts`, which adds the access token and refreshes it when it
  expires.
- To make an admin account: `npm run make-admin -w @haritha/api -- you@example.com`.

Setup, scripts and deployment: see the [main README](../../README.md).
