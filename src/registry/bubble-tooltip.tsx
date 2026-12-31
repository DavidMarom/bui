import type { ReactNode } from "react";
import { BubbleTooltip } from "@/components/ui/bubble-tooltip";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

const button =
  "min-h-11 rounded-full border border-zinc-500 bg-white px-5 font-medium text-zinc-900 hover:bg-zinc-100";

function example(name: string, label: string, props: PropValues): Example {
  return {
    name,
    props,
    render: ({ content, ...props }) => (
      <BubbleTooltip {...props} content={content as ReactNode}>
        <button type="button" className={button}>
          {label}
        </button>
      </BubbleTooltip>
    ),
    code: (attributes, { content }) => {
      // The content is required, so the code shows it even when it is empty.
      const all = content === undefined ? ['content=""', ...attributes] : attributes;
      return `import { BubbleTooltip } from "@/components/ui/bubble-tooltip";

${openTag("BubbleTooltip", all)}
  <button
    type="button"
    className="${button}"
  >
    ${label}
  </button>
</BubbleTooltip>`;
    },
  };
}

export const bubbleTooltip: ComponentEntry = {
  slug: "bubble-tooltip",
  name: "Bubble tooltip",
  description:
    "A short hint for a button or link. The element blows it out as a soap bubble that wobbles into shape, and it pops when you leave or touch it.",
  category: "Overlays",
  file: "bubble-tooltip.tsx",
  examples: [
    example("Default", "Hover over me", { content: "Touch me and I pop" }),
    example("Long text", "Archive", {
      content:
        "Moves the project out of your list. You can bring it back at any time.",
      color: "oklch(0.65 0.13 185)",
    }),
    example("Right side", "Share", {
      content: "Anyone with the link",
      side: "right",
      color: "oklch(0.65 0.2 350)",
    }),
    example("Slow motion", "Take it slow", {
      content: "Watch it grow, then pop",
      speed: 0.2,
      color: "oklch(0.6 0.18 300)",
    }),
    example("No delay", "Right away", {
      content: "No waiting here",
      delay: 0,
      side: "bottom",
      color: "oklch(0.68 0.16 50)",
    }),
  ],
  props: [
    {
      name: "content",
      type: "ReactNode",
      description:
        "What the bubble says. Text only, because people can't reach a link or button inside it.",
    },
    {
      name: "children",
      type: "ReactElement",
      description:
        "One element that can have keyboard focus, such as a button or link. An element with only an icon still needs its own aria-label.",
    },
    {
      name: "side",
      type: '"top" | "bottom" | "left" | "right"',
      default: "top",
      description:
        "Where the bubble appears. Top by default. It moves to another side when there is no room.",
    },
    {
      name: "delay",
      type: "number",
      default: 250,
      min: 0,
      max: 2000,
      step: 50,
      description:
        "How long the cursor rests on the element before the bubble appears, in milliseconds. 250 by default. With the keyboard or a tap it appears at once.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      description: "Called when the bubble appears and when it pops.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.62 0.16 255)",
      description:
        "Any CSS color for the bubble. Blue by default. Pale colors get darker outlines and dark colors get a lighter film, so the text stays easy to read.",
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
      description: "Shows the bright spots on the bubble. On by default.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the bubble. End a class with ! to replace one of the component's own, such as text-base!",
    },
    {
      name: "...props",
      type: 'ComponentProps<"span">',
      description: "Every other span attribute is passed to the bubble.",
    },
  ],
};
