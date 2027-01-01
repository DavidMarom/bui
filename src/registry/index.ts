import { bubbleButton } from "./bubble-button";
import { bubbleDialog } from "./bubble-dialog";
import { bubbleMenu } from "./bubble-menu";
import { bubbleToast } from "./bubble-toast";
import { bubbleTooltip } from "./bubble-tooltip";
import { jellyCheckboxGroup } from "./jelly-checkbox-group";
import { jellyDatePicker } from "./jelly-date-picker";
import { jellyPagination } from "./jelly-pagination";
import { jellyProgress } from "./jelly-progress";
import { jellyRadioGroup } from "./jelly-radio-group";
import { jellySelect } from "./jelly-select";
import { jellySwitch } from "./jelly-switch";
import { jellyTabs } from "./jelly-tabs";
import { sketchAccordion } from "./sketch-accordion";
import { sketchCard } from "./sketch-card";
import { sketchInput } from "./sketch-input";
import { sketchNotepad } from "./sketch-notepad";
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
  jellyPagination,
  sketchInput,
  sketchNotepad,
  jellySelect,
  jellyDatePicker,
  jellyRadioGroup,
  jellyCheckboxGroup,
  jellySwitch,
  sketchSlider,
  bubbleTooltip,
  bubbleMenu,
  bubbleDialog,
  jellyProgress,
  bubbleToast,
];

export const navItems: NavItem[] = components.map(
  ({ slug, name, category }) => ({ slug, name, category }),
);

export function getComponent(slug: string) {
  return components.find((component) => component.slug === slug);
}
