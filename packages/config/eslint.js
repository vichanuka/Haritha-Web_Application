// Shared ESLint configs. Use in an app's eslint.config.js:
//   import { node } from "@haritha/config/eslint"; export default node;
//   import { react } from "@haritha/config/eslint"; export default react;
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig } from "eslint/config";

const ignores = {
  ignores: ["**/dist/**", "**/coverage/**", "**/node_modules/**", "**/uploads/**"],
};

const unusedVars = (varsIgnorePattern) => ({
  "no-unused-vars": "off",
  "@typescript-eslint/no-unused-vars": [
    "error",
    { argsIgnorePattern: "^_", varsIgnorePattern, caughtErrors: "none" },
  ],
});

// Node: the API and scripts
export const node = defineConfig(ignores, js.configs.recommended, tseslint.configs.recommended, {
  files: ["**/*.{js,ts}"],
  languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.node },
  rules: unusedVars("^_"),
});

// React: the storefront and admin panel (Vite)
export const react = defineConfig(ignores, js.configs.recommended, tseslint.configs.recommended, {
  files: ["**/*.{js,jsx,ts,tsx}"],
  languageOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    globals: globals.browser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
  plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
  rules: {
    ...reactHooks.configs.recommended.rules,
    "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    ...unusedVars("^[A-Z_]"),
  },
});
