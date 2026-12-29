@AGENTS.md

## Project

- Package manager: pnpm.
- Commit and push to `dev`, with no feature branches or pull requests. Merge `dev` into `main` only when David asks, because every push to `main` starts a Vercel build of the live site.
- Before reporting a change as done, run `pnpm lint && pnpm typecheck && pnpm build`.
- `cacheComponents` and `partialPrefetching` are on in `next.config.ts`. They change how data fetching, caching and `<Suspense>` work: read the bundled docs on Cache Components before writing a route that reads data.
- Tailwind 4 runs through a Turbopack loader in `next.config.ts`, so there is no PostCSS or Tailwind config file. Theme tokens live in `src/app/globals.css`.
