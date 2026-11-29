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
    // Artéfacts clients vendus tels quels (code généré, non typé) — voir README.
    "src/components/artifacts/**",
    // Maquette servie telle quelle (copie de athenable-site-maquette, non réécrite) — voir public/site/assets/routes.js.
    "public/site/**",
  ]),
]);

export default eslintConfig;
