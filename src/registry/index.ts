import { card } from "./card";
import type { ComponentEntry, NavItem } from "./types";

/** Every component in the catalog. Add new entries here. */
export const components: ComponentEntry[] = [card];

export const navItems: NavItem[] = components.map(
  ({ slug, name, category }) => ({ slug, name, category }),
);

export function getComponent(slug: string) {
  return components.find((component) => component.slug === slug);
}
