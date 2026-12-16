import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Fixed port: the API only accepts browser calls from the origins in CORS_ORIGINS
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
});
