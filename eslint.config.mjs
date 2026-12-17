import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // vitrine/ is a separate Next.js project with its own lint config.
    "vitrine/**",
    // scripts/ holds standalone CommonJS ops tools run with `node` (ex.
    // déchiffrement de sauvegarde), hors de l'app : require() y est normal.
    "scripts/**",
  ]),
]);

export default eslintConfig;
