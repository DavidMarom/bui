import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Read from disk on each request to compile the classes typed in the controls.
  outputFileTracingIncludes: {
    "/components/*/classes": [
      "./src/components/ui/*.tsx",
      "./node_modules/tailwindcss/theme.css",
    ],
  },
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
