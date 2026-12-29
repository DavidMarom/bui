import { bubbleButton } from "./bubble-button";
import { jellyCheckboxGroup } from "./jelly-checkbox-group";
import { jellyRadioGroup } from "./jelly-radio-group";
import { sketchCard } from "./sketch-card";
import { sketchTextArea } from "./sketch-text-area";
import type { ComponentEntry, NavItem } from "./types";

/** Every component in the catalog. Add new entries here. */
export const components: ComponentEntry[] = [
  sketchCard,
  sketchTextArea,
  bubbleButton,
  jellyRadioGroup,
  jellyCheckboxGroup,
];

export const navItems: NavItem[] = components.map(
  ({ slug, name, category }) => ({ slug, name, category }),
);

export function getComponent(slug: string) {
  return components.find((component) => component.slug === slug);
}
