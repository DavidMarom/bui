# BUI

A catalog of UI components. Developers can preview a component, read its code, and download the file into their project.

## Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Before you open a pull request, run `pnpm lint && pnpm typecheck && pnpm build`.

## Add a component

1. Create the component in `src/components/ui/`. This is the file that developers download, so it must not import other files from this repo.
2. Describe it in `src/registry/`, with its examples and props. Use `src/registry/card.tsx` as a model.
3. Add it to the `components` array in `src/registry/index.ts`.

The sidebar, the component's page, the download link and the install command come from that entry.

## Install command

The site is also a [shadcn registry](https://ui.shadcn.com/docs/registry). Each component is served at `/r/<slug>.json`, and `/r/registry.json` lists them all:

```bash
npx shadcn@latest add https://<your-domain>/r/card.json
```

On Vercel, the command on each page uses the production domain. On another host, set `NEXT_PUBLIC_SITE_URL` when you build.

## Design

The [Impeccable](https://impeccable.style) design skill is in `.claude/skills/impeccable`. In Claude Code, run `/impeccable` to see its commands. To update it, run `npx impeccable update`.
