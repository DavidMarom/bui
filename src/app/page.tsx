import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "@/components/catalog/code-block";
import { ArrowIcon } from "@/components/catalog/icons";
import { JsonLd } from "@/components/catalog/json-ld";
import { ComponentTile } from "@/components/home/component-tile";
import { Hero } from "@/components/home/hero";
import { getTiles } from "@/components/home/tiles";
import { SketchTextArea } from "@/components/ui/sketch-text-area";
import { components } from "@/registry";
import { getAgentPrompt } from "@/registry/agent-prompt";
import { getInstallCommand } from "@/registry/shadcn";
import { siteDescription, siteName, siteUrl } from "@/registry/site";

export const metadata: Metadata = {
  alternates: { canonical: "/", types: { "text/markdown": "/llms.txt" } },
};

const container = "mx-auto w-full max-w-7xl px-5 sm:px-10 xl:px-0";

export default function Home() {
  const prompt = getAgentPrompt();
  const categories = Map.groupBy(components, ({ category }) => category);

  return (
    <>
      <JsonLd
        data={{
          "@type": "WebSite",
          name: siteName,
          alternateName: ["BUI", "bubble-ui.com"],
          url: `${siteUrl}/`,
          description: siteDescription,
        }}
      />
      <header className="bg-rail text-rail-foreground">
        <div className={`${container} flex h-16 items-center justify-between`}>
          <Link href="/" className="text-xl font-bold">
            BUI
          </Link>
          <nav aria-label="Main" className="flex text-sm font-medium sm:text-base">
            <a href="#components" className="rounded-full px-4 py-2.5 hover:bg-rail-raised">
              Components
            </a>
            <a href="#install" className="-mr-4 rounded-full px-4 py-2.5 hover:bg-rail-raised">
              Install
            </a>
          </nav>
        </div>
      </header>

      <main id="content">
        <Hero prompt={prompt} />

        <section
          id="components"
          aria-labelledby="components-title"
          className={`${container} scroll-mt-4 pt-20 lg:pt-24`}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
            <h2
              id="components-title"
              className="max-w-[20ch] text-4xl leading-tight font-bold text-balance lg:text-5xl"
            >
              Go on, touch everything
            </h2>
            <Link
              href="/components"
              prefetch
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              See the full library
              <ArrowIcon />
            </Link>
          </div>
          <p className="mt-4 max-w-prose text-lg text-muted">
            These are the real components, not pictures of them. Open one to
            change its properties and get its code.
          </p>
          <ul className="mt-12 grid gap-4 lg:grid-cols-12 lg:gap-5">
            {getTiles(components).map((tile) => (
              <ComponentTile key={tile.slug} {...tile} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="controls-title" className={`${container} py-28 lg:py-40`}>
          <SketchTextArea border={false} className="mx-auto max-w-4xl gap-6 p-0!">
            <h2
              id="controls-title"
              className="text-4xl leading-tight font-bold text-balance lg:text-5xl"
            >
              Under the jelly is a normal control
            </h2>
            <p className="text-xl leading-relaxed text-pretty lg:text-2xl lg:leading-relaxed">
              The jelly checkbox is a real checkbox, and the bead on the string
              is a real slider. They work with a keyboard, they have labels for
              screen readers, and they calm down for people who turn animations
              off.
            </p>
          </SketchTextArea>
        </section>

        <section
          id="install"
          aria-labelledby="install-title"
          className="bg-surface py-24 lg:py-32"
        >
          <div className={container}>
            <h2
              id="install-title"
              className="max-w-[20ch] text-4xl leading-tight font-bold text-balance lg:text-5xl"
            >
              Take the code with you
            </h2>
            <div className="mt-14 grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div>
                <h3 className="text-2xl font-semibold">
                  Use BUI with your coding agent
                </h3>
                <p className="mt-3 max-w-prose text-muted">
                  Copy this prompt and give it to your agent. It explains how to
                  add BUI components to your project.
                </p>
              </div>
              <CodeBlock label="Agent prompt" code={prompt} prose />
            </div>
            <div className="mt-16 grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div>
                <h3 className="text-2xl font-semibold">Or add one yourself</h3>
                <p className="mt-3 max-w-prose text-muted">
                  Run a command in a project that is set up for shadcn, or
                  download the file from the component’s page. You need React and
                  Tailwind CSS, and nothing else.
                </p>
              </div>
              <CodeBlock
                label="Terminal"
                code={getInstallCommand(
                  components.find(({ slug }) => slug === "bubble-button")!,
                )}
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-rail text-rail-foreground">
        <nav
          aria-label="All components"
          className={`${container} grid grid-cols-2 gap-x-8 gap-y-10 py-16 lg:grid-cols-4`}
        >
          {[...categories].map(([category, group]) => (
            <div key={category}>
              <h2 className="font-bold text-rail-muted">{category}</h2>
              <ul className="mt-3">
                {group.map(({ slug, name }) => (
                  <li key={slug}>
                    <Link
                      href={`/components/${slug}`}
                      prefetch
                      className="inline-block py-1.5 underline-offset-4 hover:underline"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </footer>
    </>
  );
}
