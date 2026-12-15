import { defineConfig } from "tsup";

// Production build: bundles src/ (and the internal @haritha/* packages) into
// dist/server.js. npm dependencies stay external and are installed as usual.
export default defineConfig({
  entry: ["src/server.ts"],
  format: ["esm"],
  platform: "node",
  target: "node20",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  noExternal: [/^@haritha\//],
});
