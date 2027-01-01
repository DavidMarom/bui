import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CodeBlock } from "@/components/catalog/code-block";
import { DownloadIcon } from "@/components/catalog/icons";
import { JsonLd } from "@/components/catalog/json-ld";
import { Playground } from "@/components/catalog/playground";
import { components, getComponent } from "@/registry";
import { getInstallCommand } from "@/registry/shadcn";
import { siteName, siteUrl } from "@/registry/site";
import { getSource } from "@/registry/source";

/**
 * Everything here depends on the slug, so there is no shared shell to show early.
 * The pages are static and links prefetch them, so navigation is still fast, and
 * the first load has the full page instead of a placeholder.
 */
export const instant = false;

export function generateStaticParams() {
  return components.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/components/[slug]">): Promise<Metadata> {
  const component = getComponent((await params).slug);
  if (!component) return {};
  const path = `/components/${component.slug}`;
  return {
    title: `${component.name} React component`,
    description: `${component.description} For React and Tailwind CSS.`,
    alternates: {
      canonical: path,
      types: { "text/markdown": `${path}.md` },
    },
  };
}

export default async function ComponentPage({
  params,
}: PageProps<"/components/[slug]">) {
  const component = getComponent((await params).slug);
  if (!component) notFound();

  const url = `${siteUrl}/components/${component.slug}`;

  return (
    <article className="mx-auto flex max-w-6xl flex-col gap-12">
      <JsonLd
        data={{
          "@graph": [
            {
              "@type": "SoftwareSourceCode",
              name: component.name,
              description: component.description,
              url,
              programmingLanguage: "TypeScript",
              runtimePlatform: "React",
              isPartOf: {
                "@type": "WebSite",
                name: siteName,
                url: `${siteUrl}/`,
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { name: siteName, item: `${siteUrl}/` },
                { name: "All components", item: `${siteUrl}/components` },
                { name: component.name, item: url },
              ].map((item, index) => ({
                "@type": "ListItem",
                position: index + 1,
                ...item,
              })),
            },
          ],
        }}
      />
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex-1 basis-96">
          <h1 className="text-3xl font-semibold">{component.name}</h1>
          <p className="mt-2 max-w-prose text-muted">{component.description}</p>
        </div>
        <a
          href={`/components/${component.slug}/download`}
          download={component.file}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          <DownloadIcon />
          Download {component.file}
        </a>
      </header>

      <Playground slug={component.slug} />

      <section aria-labelledby="install" className="flex flex-col gap-4">
        <h2 id="install" className="text-xl font-semibold">
          Install
        </h2>
        <p className="max-w-prose text-muted">
          Run this command in a project that is set up for shadcn, or download
          the file and add it yourself. The component needs React and Tailwind
          CSS.
        </p>
        <CodeBlock label="Terminal" code={getInstallCommand(component)} />
      </section>

      <section aria-labelledby="props" className="flex flex-col gap-4">
        <h2 id="props" className="text-xl font-semibold">
          Props
        </h2>
        <div
          className="overflow-x-auto"
          role="region"
          aria-label="Props table"
          tabIndex={0}
        >
          <table className="w-full min-w-xl text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="py-3 pr-6 font-medium">Name</th>
                <th className="py-3 pr-6 font-medium">Type</th>
                <th className="py-3 font-medium">Description</th>
              </tr>
            </thead>
            <tbody>
              {component.props.map((prop) => (
                <tr
                  key={prop.name}
                  className="border-b border-line align-top last:border-0"
                >
                  <td className="py-3 pr-6 font-mono">{prop.name}</td>
                  <td className="py-3 pr-6 font-mono whitespace-nowrap text-muted">
                    {prop.type}
                  </td>
                  <td className="max-w-prose py-3">{prop.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="source" className="flex flex-col gap-4">
        <h2 id="source" className="text-xl font-semibold">
          Source
        </h2>
        <CodeBlock label={component.file} code={getSource(component)} />
      </section>
    </article>
  );
}
