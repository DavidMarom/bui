import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CodeBlock } from "@/components/catalog/code-block";
import { DownloadIcon } from "@/components/catalog/icons";
import { Stage } from "@/components/catalog/stage";
import { components, getComponent } from "@/registry";
import { getInstallCommand } from "@/registry/shadcn";
import { getSource } from "@/registry/source";

export function generateStaticParams() {
  return components.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/components/[slug]">): Promise<Metadata> {
  const component = getComponent((await params).slug);
  return { title: component?.name, description: component?.description };
}

export default async function ComponentPage({
  params,
}: PageProps<"/components/[slug]">) {
  const component = getComponent((await params).slug);
  if (!component) notFound();

  return (
    <article className="mx-auto flex max-w-5xl flex-col gap-12">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {component.name}
          </h1>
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

      <section aria-labelledby="examples">
        <h2 id="examples" className="sr-only">
          Examples
        </h2>
        <Stage examples={component.examples} />
      </section>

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

      <section aria-labelledby="usage" className="flex flex-col gap-4">
        <h2 id="usage" className="text-xl font-semibold">
          Usage
        </h2>
        <CodeBlock label="Example" code={component.usage} />
      </section>

      <section aria-labelledby="props" className="flex flex-col gap-4">
        <h2 id="props" className="text-xl font-semibold">
          Props
        </h2>
        <div
          className="overflow-x-auto"
          role="region"
          aria-labelledby="props"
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
