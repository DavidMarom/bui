import { components } from "./index";
import { siteUrl } from "./site";
import { getSource } from "./source";
import type { ComponentEntry } from "./types";

export function getInstallCommand({ slug }: ComponentEntry) {
  return `npx shadcn@latest add ${new URL(`/r/${slug}.json`, siteUrl)}`;
}

function describe(component: ComponentEntry) {
  return {
    name: component.slug,
    type: "registry:ui",
    title: component.name,
    description: component.description,
    files: [{ path: `ui/${component.file}`, type: "registry:ui" }],
  };
}

/** https://ui.shadcn.com/docs/registry/registry-item-json */
export function getRegistryItem(component: ComponentEntry) {
  const item = describe(component);
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    ...item,
    files: item.files.map((file) => ({
      ...file,
      content: getSource(component),
    })),
  };
}

/** https://ui.shadcn.com/docs/registry/registry-json */
export function getRegistryIndex() {
  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "bui",
    homepage: siteUrl,
    items: components.map(describe),
  };
}
