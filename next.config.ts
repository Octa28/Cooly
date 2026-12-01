import type { NextConfig } from "next";

// `npm run build:pages` sets these to build a static copy for GitHub Pages (see .github/workflows/pages.yml).
// Pages serves plain files from https://octa28.github.io/Cooly/, so every URL gets the /Cooly prefix.
const pagesExport = process.env.PAGES_EXPORT === "1";
const basePath = pagesExport ? (process.env.PAGES_BASE_PATH ?? "/Cooly") : "";

const nextConfig: NextConfig = {
  ...(pagesExport && {
    output: "export",
    basePath,
    trailingSlash: true, // /recipes/ → recipes/index.html, which Pages serves without extra rules
  }),
  // Plain <img> tags (recipe photos, lib/photos.ts) need the prefix added by hand.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Partial prerendering can't run in a static export, so these stay on only for the normal server build.
  cacheComponents: !pagesExport,
  partialPrefetching: !pagesExport,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
