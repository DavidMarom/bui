import type { ReactNode } from "react";
import { BubbleButton } from "@/components/ui/bubble-button";
import { jsxText, openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

function example(name: string, props: PropValues): Example {
  return {
    name,
    props,
    render: ({ children, onClick, ...props }) => (
      <BubbleButton
        {...props}
        // The log can't show a whole event, only its type.
        onClick={({ type }) => (onClick as (type: string) => void)(type)}
      >
        {children as ReactNode}
      </BubbleButton>
    ),
    code: (attributes, { children }) => `import { BubbleButton } from "@/components/ui/bubble-button";

${openTag("BubbleButton", attributes)}
  ${jsxText(String(children ?? ""))}
</BubbleButton>`,
  };
}

export const bubbleButton: ComponentEntry = {
  slug: "bubble-button",
  name: "Bubble button",
  description:
    "A button made of soap film. The cursor dents its wall, a click pops it, and a new bubble grows around the text.",
  category: "Actions",
  file: "bubble-button.tsx",
  examples: [
    example("Default", { children: "Pop me" }),
    example("Large", {
      children: "Blow a bubble",
      size: "lg",
      color: "oklch(0.65 0.2 350)",
    }),
    example("Slow motion", {
      children: "Take it slow",
      size: "lg",
      speed: 0.2,
      color: "oklch(0.6 0.18 300)",
    }),
    example("No pop", {
      children: "Just wobble",
      pop: false,
      color: "oklch(0.65 0.13 185)",
    }),
    example("Rounded box", {
      children: "Softer corners",
      size: "lg",
      className: "rounded-2xl!",
      color: "oklch(0.68 0.16 50)",
    }),
    example("Disabled", { children: "Not available", disabled: true }),
  ],
  props: [
    {
      name: "children",
      type: "ReactNode",
      description:
        "The text of the button. It stays in place while the bubble pops. A button with only an icon needs an aria-label.",
    },
    {
      name: "onClick",
      type: "(event: MouseEvent) => void",
      description:
        "Called at once when someone clicks. It does not wait for the animation.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the button and its text. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.62 0.16 255)",
      description:
        "Any CSS color for the bubble. Blue by default. Pale colors get darker outlines and dark colors get a lighter film, so the button stays easy to see and read.",
    },
    {
      name: "pop",
      type: "boolean",
      default: true,
      description:
        "Bursts the bubble on each click. On by default. When it is off, a click only makes the bubble wobble.",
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
      description:
        "Shows the bright spots and the rainbow rim. On by default.",
    },
    {
      name: "disabled",
      type: "boolean",
      description: "Turns off the button. The bubble turns grey and stays still.",
    },
    {
      name: "type",
      type: '"button" | "submit" | "reset"',
      default: "button",
      description:
        'What the button does in a form. "button" by default, so use "submit" to send the form.',
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes. End a class with ! to replace one of the component's own, such as rounded-2xl!",
    },
    {
      name: "...props",
      type: 'ComponentProps<"button">',
      description: "Every other button attribute is passed to the button.",
    },
  ],
};
