/**
 * The public address of the catalog, without a slash at the end. bubble-ui.com
 * and bui-neon.vercel.app redirect to it. To use another one, set
 * NEXT_PUBLIC_SITE_URL when you build.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NODE_ENV === "production"
    ? "https://www.bubble-ui.com"
    : "http://localhost:3000")
).replace(/\/+$/, "");

export const siteName = "Bubble UI";

export const siteDescription =
  "Bubble UI (BUI) is a catalog of React and Tailwind CSS components with playful, physical motion. Try them live, then copy one file or install with the shadcn CLI.";
