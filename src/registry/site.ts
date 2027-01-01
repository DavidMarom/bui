/**
 * The public address of the catalog, without a slash at the end. Vercel sets
 * VERCEL_PROJECT_PRODUCTION_URL. On another host, set NEXT_PUBLIC_SITE_URL.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");

export const siteName = "BUI";

export const siteDescription =
  "Bubble UI (BUI) is a catalog of React and Tailwind CSS components with playful, physical motion. Try them live, then copy one file or install with the shadcn CLI.";
