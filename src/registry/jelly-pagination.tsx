import { JellyPagination } from "@/components/ui/jelly-pagination";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

function example(name: string, label: string, props: PropValues): Example {
  return {
    name,
    props: { pages: 1, ...props },
    render: ({ pages, ...props }) => (
      <JellyPagination {...props} pages={Number(pages ?? 1)} aria-label={label} />
    ),
    code: (attributes, { pages }) => {
      // The number of pages is required, so the code shows it even when it is empty.
      const all = pages === undefined ? ["pages={1}", ...attributes] : attributes;
      return `import { JellyPagination } from "@/components/ui/jelly-pagination";

${openTag("JellyPagination", [...all, `aria-label="${label}"`]).replace(/(\n?)>$/, (_, line) => (line ? "\n/>" : " />"))}`;
    },
  };
}

export const jellyPagination: ComponentEntry = {
  slug: "jelly-pagination",
  name: "Jelly pagination",
  description:
    "Goes through a long list page by page. The jelly flings itself to the page you choose and bumps the numbers on its way. In the middle of a long list it holds its place while the numbers rush through it.",
  category: "Navigation",
  file: "jelly-pagination.tsx",
  examples: [
    example("Default", "Recipes", { pages: 12 }),
    example("Few pages", "Photos", {
      pages: 5,
      defaultPage: 2,
      color: "oklch(0.72 0.13 255)",
    }),
    example("Large", "Recipes", {
      pages: 9,
      defaultPage: 5,
      size: "lg",
      color: "oklch(0.7 0.18 350)",
    }),
    example("More numbers", "Search results", {
      pages: 200,
      defaultPage: 100,
      siblings: 2,
      color: "oklch(0.76 0.15 60)",
    }),
    example("Slow motion", "Recipes", {
      pages: 12,
      defaultPage: 6,
      speed: 0.2,
      color: "oklch(0.72 0.14 300)",
    }),
  ],
  props: [
    {
      name: "pages",
      type: "number",
      min: 1,
      max: 9999,
      step: 1,
      description: "How many pages there are.",
    },
    {
      name: "defaultPage",
      type: "number",
      default: 1,
      min: 1,
      step: 1,
      restartOn: (value) => value,
      description: "The page at first. 1 by default.",
    },
    {
      name: "page",
      type: "number",
      min: 1,
      step: 1,
      description:
        "The current page, when you control the pagination yourself. Use it with onPageChange.",
    },
    {
      name: "onPageChange",
      type: "(page: number) => void",
      updates: "page",
      description: "Called with the new page when someone goes there.",
    },
    {
      name: "siblings",
      type: "number",
      default: 1,
      min: 0,
      max: 5,
      step: 1,
      description:
        "How many pages to show on each side of the current one. 1 by default. It shows fewer when there is no room.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the numbers and arrows. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.6 0.118 185)",
      description:
        "Any CSS color for the jelly. Teal by default. Dark colors get a lighter jelly, so the number on it stays easy to read.",
    },
    {
      name: "speed",
      type: "number",
      default: 1,
      min: 0.1,
      max: 10,
      step: 0.1,
      description:
        "How fast the animation plays. 1 by default; 2 is twice as fast and 0.5 is half as fast.",
    },
    {
      name: "shine",
      type: "boolean",
      default: true,
      description: "Shows the bright spots on the jelly. On by default.",
    },
    {
      name: "previousLabel",
      type: "string",
      default: "Previous page",
      description: "The name of the arrow back, for screen readers.",
    },
    {
      name: "nextLabel",
      type: "string",
      default: "Next page",
      description: "The name of the arrow forward, for screen readers.",
    },
    {
      name: "getPageLabel",
      type: "(page: number) => string",
      control: "none",
      description:
        "Gives the name of a page for screen readers, such as for another language. “Page 3” by default.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the outer element. It is as wide as its container, with the numbers in the middle. Use justify-start! to move them.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"nav">',
      description:
        "Every other nav attribute is passed to the outer element. Set an aria-label that says what the pages are of.",
    },
  ],
};
