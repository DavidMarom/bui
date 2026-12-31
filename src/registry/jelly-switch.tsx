import type { ReactNode } from "react";
import { JellySwitch } from "@/components/ui/jelly-switch";
import { jsxText, openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

function example(name: string, props: PropValues): Example {
  return {
    name,
    props,
    render: ({ children, ...props }) => (
      <JellySwitch {...props}>{children as ReactNode}</JellySwitch>
    ),
    code: (attributes, { children }) => `import { JellySwitch } from "@/components/ui/jelly-switch";

${openTag("JellySwitch", attributes)}
  ${jsxText(String(children ?? ""))}
</JellySwitch>`,
  };
}

export const jellySwitch: ComponentEntry = {
  slug: "jelly-switch",
  name: "Jelly switch",
  description:
    "Turns one setting on or off. A blob of jelly leaps across the track, splashes against the far end and knocks the whole switch along.",
  category: "Forms",
  file: "jelly-switch.tsx",
  examples: [
    example("Default", { children: "Airplane mode", defaultChecked: true }),
    example("Large", {
      children: "Night light",
      size: "lg",
      color: "oklch(0.58 0.19 295)",
    }),
    example("Slow motion", {
      children: "Take it slow",
      size: "lg",
      speed: 0.2,
      color: "oklch(0.6 0.2 5)",
    }),
    example("No shine", {
      children: "Weekly summary",
      shine: false,
      defaultChecked: true,
      color: "oklch(0.6 0.19 40)",
    }),
    example("Disabled", {
      children: "Automatic updates (always on)",
      disabled: true,
      defaultChecked: true,
    }),
  ],
  props: [
    {
      name: "children",
      type: "ReactNode",
      description:
        "The label. It says what the switch turns on, and stays the same in both states. A switch without a label needs an aria-label.",
    },
    {
      name: "defaultChecked",
      type: "boolean",
      restartOn: (value) => value,
      description: "Starts the switch on. Off by default.",
    },
    {
      name: "checked",
      type: "boolean",
      // React does not switch a mounted input between controlled and not controlled.
      restartOn: (value) => value === undefined,
      description:
        "The state, when you control the switch yourself. Use it with onCheckedChange.",
    },
    {
      name: "onCheckedChange",
      type: "(checked: boolean) => void",
      updates: "checked",
      description:
        "Called at once with the new state when someone turns the switch on or off.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the switch and its text. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.6 0.118 185)",
      description:
        "Any CSS color for the jelly when the switch is on. Teal by default. Pale colors get darker outlines, so they stay easy to see.",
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
      name: "disabled",
      type: "boolean",
      description: "Turns off the control, so that nobody can change it.",
    },
    {
      name: "name",
      type: "string",
      description:
        'The field name when the switch is part of a form. The form sends "on" when it is on, and nothing when it is off.',
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the label. End a class with ! to replace one of the component's own, such as gap-6!",
    },
    {
      name: "...props",
      type: 'ComponentProps<"input">',
      description:
        "Every other input attribute is passed to the checkbox input, such as aria-describedby to connect a hint.",
    },
  ],
};
