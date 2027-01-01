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
  // Coding agents get Markdown from the address of a page, by adding .md or asking for it.
  async rewrites() {
    const has = [
      { type: "header" as const, key: "accept", value: ".*text/markdown.*" },
    ];
    return {
      beforeFiles: [
        {
          source: "/components/:slug.md",
          destination: "/components/:slug/markdown",
        },
        {
          source: "/components/:slug",
          has,
          destination: "/components/:slug/markdown",
        },
        { source: "/components", has, destination: "/llms.txt" },
        { source: "/", has, destination: "/llms.txt" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  // The address before the site had its own domain.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "bui-neon.vercel.app" }],
        destination: "https://www.bubble-ui.com/:path*",
        permanent: true,
      },
    ];
  },
  // Files for tools. Search results should show the component's page instead.
  async headers() {
    const headers = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/r/:file", headers },
      { source: "/components/:slug/download", headers },
      { source: "/components/:slug/classes", headers },
    ];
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
