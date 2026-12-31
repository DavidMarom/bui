import { SketchSlider } from "@/components/ui/sketch-slider";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

function example(name: string, label: string, props: PropValues): Example {
  return {
    name,
    props: { className: "max-w-sm", ...props },
    render: (props) => <SketchSlider {...props} aria-label={label} />,
    code: (attributes) => `import { SketchSlider } from "@/components/ui/sketch-slider";

${openTag("SketchSlider", [...attributes, `aria-label="${label}"`]).replace(/(\n?)>$/, (_, line) => (line ? "\n/>" : " />"))}`,
  };
}

export const sketchSlider: ComponentEntry = {
  slug: "sketch-slider",
  name: "Sketch slider",
  description:
    "Picks a number with a bead on a hand-drawn string. The string bends while you hold the bead, twangs when you let go, and rings when the cursor strums it.",
  category: "Forms",
  file: "sketch-slider.tsx",
  examples: [
    example("Default", "Volume", { defaultValue: 40 }),
    example("Large", "Brightness", {
      defaultValue: 65,
      size: "lg",
      pull: 26,
      color: "oklch(0.65 0.2 350)",
    }),
    example("Steps", "Rating", {
      defaultValue: 3,
      min: 1,
      max: 5,
      color: "oklch(0.6 0.118 185)",
    }),
    example("Slow motion", "Tempo", {
      defaultValue: 50,
      size: "lg",
      pull: 30,
      speed: 0.2,
      color: "oklch(0.6 0.18 300)",
    }),
    example("Tight string", "Zoom", {
      defaultValue: 50,
      pull: 0,
      color: "oklch(0.62 0.16 255)",
    }),
    example("Disabled", "Balance", { defaultValue: 50, disabled: true }),
  ],
  props: [
    {
      name: "defaultValue",
      type: "number",
      restartOn: (value) => value,
      description: "The number at first. Halfway between min and max by default.",
    },
    {
      name: "value",
      type: "number",
      // React does not switch a mounted input between controlled and not controlled.
      restartOn: (value) => value === undefined,
      description:
        "The current number, when you control the slider yourself. Use it with onValueChange.",
    },
    {
      name: "onValueChange",
      type: "(value: number) => void",
      updates: "value",
      description: "Called with the new number each time the bead moves.",
    },
    {
      name: "min",
      type: "number",
      default: 0,
      description: "The lowest number. 0 by default.",
    },
    {
      name: "max",
      type: "number",
      default: 100,
      description: "The highest number. 100 by default.",
    },
    {
      name: "step",
      type: "number",
      default: 1,
      min: 0.01,
      step: 0.01,
      description: "The distance between two numbers. 1 by default.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the bead and the line. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.65 0.19 40)",
      description:
        "Any CSS color for the bead and the line behind it. Orange by default. Pale colors get darker outlines, so they stay easy to see.",
    },
    {
      name: "pull",
      type: "number",
      default: 18,
      min: 0,
      max: 40,
      step: 1,
      description:
        "How far the string can be pulled up or down, in pixels. 18 by default; 0 keeps it straight. It also stays straight for people who turn animations off.",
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
      name: "disabled",
      type: "boolean",
      description: "Turns off the slider. It turns grey and stays still.",
    },
    {
      name: "name",
      type: "string",
      description: "The field name when the slider is part of a form.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the slider, such as max-w-sm. It is as wide as its container by default.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"input">',
      description:
        "Every other input attribute is passed to the range input. A name is necessary for screen readers: an aria-label, or an id with a label element. Use aria-valuetext when the number needs a unit.",
    },
  ],
};
