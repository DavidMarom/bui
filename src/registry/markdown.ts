import { getAttributes, getInitialValues } from "./controls";
import { components } from "./index";
import { getInstallCommand } from "./shadcn";
import { siteDescription, siteName, siteUrl } from "./site";
import { getSource } from "./source";
import type { ComponentEntry } from "./types";

/** The catalog as Markdown, in the format of https://llmstxt.org */
export function getCatalogMarkdown() {
  const categories = Map.groupBy(components, ({ category }) => category);
  const lists = [...categories].map(
    ([category, group]) =>
      `## ${category}\n\n${group
        .map(
          ({ slug, name, description }) =>
            `- [${name}](${siteUrl}/components/${slug}.md): ${description}`,
        )
        .join("\n")}`,
  );

  return `# ${siteName}

> ${siteDescription}

- Components need React 19 and Tailwind CSS 4, and no other packages.
- Each component is one self-contained \`.tsx\` file that you keep in your own project. BUI is not an npm package.
- Components work with a keyboard and a screen reader, and have a calm version for people who turn animations off.
- To add one to a project that is set up for shadcn, run \`npx shadcn@latest add ${siteUrl}/r/<name>.json\`, such as \`${getInstallCommand(components[0])}\`.
- In any other project, save \`${siteUrl}/components/<name>/download\` as \`<name>.tsx\`.

Each link below opens a Markdown page with the component's props, examples and source code. Without \`.md\`, the same address is the page with the live demo.

${lists.join("\n\n")}

## Optional

- [Registry index](${siteUrl}/r/registry.json): every component in the shadcn registry format
- [Sitemap](${siteUrl}/sitemap.xml): every page of the site
`;
}

/** A component's page as Markdown, for coding agents. */
export function getComponentMarkdown(component: ComponentEntry) {
  const { slug, name, description, file, props, examples } = component;
  const cell = (text: string) => text.replace(/\|/g, "\\|");

  const rows = props.map(
    (prop) =>
      `| \`${prop.name}\` | \`${cell(prop.type)}\` | ${cell(prop.description)} |`,
  );
  const demos = examples.map((example) => {
    const values = getInitialValues(component, example);
    const code = example.code(getAttributes(props, values), values);
    return `### ${example.name}\n\n\`\`\`tsx\n${code}\n\`\`\``;
  });

  return `# ${name}

> ${description}

A React and Tailwind CSS component from [${siteName}](${siteUrl}/llms.txt). Live demo: ${siteUrl}/components/${slug}

## Install

In a project that is set up for shadcn:

\`\`\`bash
${getInstallCommand(component)}
\`\`\`

In any other project with React 19 and Tailwind CSS 4, save ${siteUrl}/components/${slug}/download as \`${file}\`. It needs no other files or packages.

## Props

| Name | Type | Description |
| --- | --- | --- |
${rows.join("\n")}

## Examples

${demos.join("\n\n")}

## Source

\`\`\`tsx
${getSource(component).trimEnd()}
\`\`\`
`;
}

/** `path` is the page with the same content, which search engines should list instead. */
export function markdownResponse(markdown: string, path: string) {
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${siteUrl}${path}>; rel="canonical"`,
      Vary: "Accept",
    },
  });
}
