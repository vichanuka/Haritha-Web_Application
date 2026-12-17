/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API, e.g. http://localhost:4000 (see .env.example) */
  readonly VITE_API_URL?: string;
  /** The storefront, for "View store" links, e.g. http://localhost:5173 */
  readonly VITE_STORE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
