# BUI

A catalog of UI components. Developers can preview a component, read its code, and download the file into their project.

## Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Work on the `dev` branch. Before you push, run `pnpm lint && pnpm typecheck && pnpm build`.

Vercel deploys `main` to the live site. Pushes to `dev` do not start a Vercel build, because `vercel.json` turns that off.

## Add a component

1. Create the component in `src/components/ui/`. This is the file that developers download, so it must not import other files from this repo.
2. Describe it in `src/registry/`, with its examples and props. Use `src/registry/sketch-card.tsx` as a model.
3. Add it to the `components` array in `src/registry/index.ts`.

Each example is a function that spreads the props it is given on the component. That is what lets the controls on the page change them. A prop gets its control from its `type`: a toggle for `boolean`, a field for `string`, `number` and `ReactNode`, a list for a union such as `"md" | "lg"`, buttons for a `string[]` whose choices are in the example's `options`, and a log for a function. Set `control` on the prop to choose another one, such as `"color"`, and set `default` to the component's default value.

The sidebar, the component's page, its place on the full list at `/components`, its tile on the home page, the download link, the install command, the agent prompt on the home page, the sitemap and the Markdown for AI agents come from that entry. The rest of the prompt is in `src/registry/agent-prompt.ts`. To choose the example, width and background of the tile, add the component to `src/components/home/tiles.ts`.

## App images

The favicon, the app icons and the iOS splash screens are drawn from `src/app/icon.svg` and `src/app/bubble-ui-logo.png`. After you change one of them, or add a screen size to `src/app/splash-screens.ts`, run this with Node 22.6 or later and commit the result:

```bash
pnpm app-images
```

Android and desktop browsers build their own splash screen from `src/app/manifest.ts`.

## Install command

The site is also a [shadcn registry](https://ui.shadcn.com/docs/registry). Each component is served at `/r/<slug>.json`, and `/r/registry.json` lists them all:

```bash
npx shadcn@latest add https://www.bubble-ui.com/r/sketch-card.json
```

The command on each page uses the address in `src/registry/site.ts`. For a site at another address, set `NEXT_PUBLIC_SITE_URL` when you build.

## Search engines and AI agents

- `/robots.txt` lets every crawler in, and `/sitemap.xml` lists every page.
- `/llms.txt` is the catalog as Markdown, and `/components/<slug>.md` is a component's page with its props, examples and source. A request that accepts `text/markdown` gets the same from the normal addresses. The text is in `src/registry/markdown.ts`.
- The site's name and description are in `src/registry/site.ts`. The image that shared links show is `src/app/opengraph-image.png`.

These all use the same address as the install command, `https://www.bubble-ui.com`. The old `bui-neon.vercel.app` address redirects there, in `next.config.ts`.

## Design

The [Impeccable](https://impeccable.style) design skill is in `.claude/skills/impeccable`. In Claude Code, run `/impeccable` to see its commands. To update it, run `npx impeccable update`.
