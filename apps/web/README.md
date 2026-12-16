# @haritha/web: storefront

The customer shop: browse plants, cart, checkout (Stripe) and order history. React 19 + Vite.

```bash
npm run dev:web          # from the repository root, http://localhost:5173
npm run build -w @haritha/web
```

- `VITE_API_URL` (in `.env`, see `.env.example`) is the API's base URL. It is read at build time.
- All API calls go through `src/lib/api.ts`, which adds the access token and refreshes it when it
  expires.
- Shared constants (categories, delivery fee) come from `@haritha/shared/constants`.

Setup, scripts and deployment: see the [main README](../../README.md).
