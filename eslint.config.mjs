import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextCoreWebVitals,
  {
    rules: {
      // Reading localStorage / media queries after mount (hydration-safe) is an intentional use of effects here.
      "react-hooks/set-state-in-effect": "off",
      // /admin/export is a route handler (CSV download), not a page.
      "@next/next/no-html-link-for-pages": "off",
      // Artwork may be a user-uploaded URL of unknown origin; plain <img> is intentional.
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
