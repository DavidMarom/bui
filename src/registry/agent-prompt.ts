import { components } from "./index";
import { siteUrl } from "./shadcn";

/** What a visitor gives their coding agent, so that it can use BUI in their project. */
export function getAgentPrompt() {
  const list = components
    .map(({ slug, name, description }) => `- ${slug} (${name}): ${description}`)
    .join("\n");

  return `Use BUI components in this project. BUI is a catalog of React components with playful, physical motion: ${siteUrl}

Components:
${list}

The current list is at ${siteUrl}/r/registry.json.

How to add one:
1. Check that the project uses React 19 and Tailwind CSS 4. If it does not, tell me before you change anything.
2. Read the component's page for its props and examples: ${siteUrl}/components/<name>
3. If the project has a components.json file, run: npx shadcn@latest add ${siteUrl}/r/<name>.json
   If it does not, save the file from ${siteUrl}/components/<name>/download as <name>.tsx in the project's UI components folder. It needs no other files or packages.
4. Import the component from where it was saved, and set its props to fit the project's design.

Replace <name> with a name from the list, such as ${components[0].slug}. Keep the component's keyboard, screen reader and reduced-motion support if you edit its code.

If I have not said which component I want or where it goes, suggest where BUI would fit in this project and ask me before you add anything.`;
}
