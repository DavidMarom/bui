import { bubbleButton } from "./bubble-button";
import { bubbleDialog } from "./bubble-dialog";
import { bubbleTooltip } from "./bubble-tooltip";
import { jellyCheckboxGroup } from "./jelly-checkbox-group";
import { jellyProgress } from "./jelly-progress";
import { jellyRadioGroup } from "./jelly-radio-group";
import { jellySwitch } from "./jelly-switch";
import { jellyTabs } from "./jelly-tabs";
import { sketchAccordion } from "./sketch-accordion";
import { sketchCard } from "./sketch-card";
import { sketchInput } from "./sketch-input";
import { sketchSlider } from "./sketch-slider";
import { sketchTable } from "./sketch-table";
import { sketchTextArea } from "./sketch-text-area";
import type { ComponentEntry, NavItem } from "./types";

/** Every component in the catalog. Add new entries here. */
export const components: ComponentEntry[] = [
  sketchCard,
  sketchTextArea,
  sketchAccordion,
  sketchTable,
  bubbleButton,
  jellyTabs,
  sketchInput,
  jellyRadioGroup,
  jellyCheckboxGroup,
  jellySwitch,
  sketchSlider,
  bubbleTooltip,
  bubbleDialog,
  jellyProgress,
];

export const navItems: NavItem[] = components.map(
  ({ slug, name, category }) => ({ slug, name, category }),
);

export function getComponent(slug: string) {
  return components.find((component) => component.slug === slug);
}
