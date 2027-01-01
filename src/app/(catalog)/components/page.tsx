import type { Metadata } from "next";
import Link from "next/link";
import { components } from "@/registry";

export const metadata: Metadata = {
  title: "All React components",
  description: `Every component in the Bubble UI catalog, for React and Tailwind CSS: ${components
    .map(({ name }) => name.toLowerCase())
    .join(", ")}.`,
  alternates: {
    canonical: "/components",
    types: { "text/markdown": "/llms.txt" },
  },
};

export default function ComponentsPage() {
  const categories = Map.groupBy(components, ({ category }) => category);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-semibold">All components</h1>
      <p className="mt-2 max-w-prose text-muted">
        Open a component to try it, change its properties and get its code.
      </p>
      {[...categories].map(([category, group]) => (
        <section key={category} aria-labelledby={category} className="mt-12">
          <h2 id={category} className="text-xl font-semibold">
            {category}
          </h2>
          <ul className="mt-4 border-t border-line">
            {group.map(({ slug, name, description }) => (
              <li key={slug} className="border-b border-line">
                <Link
                  href={`/components/${slug}`}
                  prefetch
                  className="group grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:items-baseline sm:gap-6"
                >
                  <span className="text-lg font-semibold underline-offset-4 group-hover:underline">
                    {name}
                  </span>
                  <span className="text-muted">{description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
