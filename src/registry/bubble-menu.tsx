import {
  BubbleMenu,
  BubbleMenuItem,
  BubbleMenuLine,
} from "@/components/ui/bubble-menu";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

const button =
  "min-h-11 rounded-full border border-zinc-500 bg-white px-5 font-medium text-zinc-900 hover:bg-zinc-100";

/** An item, or a line between two groups. */
type Item = { text: string; disabled?: boolean; className?: string } | "line";

function example(
  name: string,
  trigger: string,
  props: PropValues,
  items: Item[],
): Example {
  return {
    name,
    props,
    render: (props) => (
      <BubbleMenu
        {...props}
        trigger={
          <button type="button" className={button}>
            {trigger}
          </button>
        }
      >
        {items.map((item, index) =>
          item === "line" ? (
            <BubbleMenuLine key={index} />
          ) : (
            <BubbleMenuItem
              key={index}
              disabled={item.disabled}
              className={item.className}
            >
              {item.text}
            </BubbleMenuItem>
          ),
        )}
      </BubbleMenu>
    ),
    code: (attributes) => `import {
  BubbleMenu,
  BubbleMenuItem,${items.includes("line") ? "\n  BubbleMenuLine," : ""}
} from "@/components/ui/bubble-menu";

${openTag("BubbleMenu", [
  ...attributes,
  `trigger={
    <button
      type="button"
      className="${button}"
    >
      ${trigger}
    </button>
  }`,
])}
${items
  .map((item) => {
    if (item === "line") return "  <BubbleMenuLine />";
    const others = [
      item.disabled && " disabled",
      item.className && ` className="${item.className}"`,
    ];
    return `  <BubbleMenuItem${others.filter(Boolean).join("")}>${item.text}</BubbleMenuItem>`;
  })
  .join("\n")}
</BubbleMenu>`,
  };
}

const photo: Item[] = [
  { text: "Rename" },
  { text: "Duplicate" },
  { text: "Move to album" },
  "line",
  { text: "Delete", className: "text-red-800" },
];

export const bubbleMenu: ComponentEntry = {
  slug: "bubble-menu",
  name: "Bubble menu",
  description:
    "A list of actions behind a button. The button blows it out as a soap bubble and the items drop into place. The wall bulges beside the item you point at, and the bubble pops when you choose one.",
  category: "Overlays",
  file: "bubble-menu.tsx",
  examples: [
    example("Default", "Photo actions", {}, photo),
    example(
      "Disabled item",
      "Edit",
      { color: "oklch(0.65 0.13 185)" },
      [
        { text: "Undo" },
        { text: "Redo", disabled: true },
        "line",
        { text: "Cut" },
        { text: "Copy" },
        { text: "Paste" },
      ],
    ),
    example(
      "Above",
      "Share",
      { side: "top", align: "center", color: "oklch(0.65 0.2 350)" },
      [{ text: "Copy link" }, { text: "Send by email" }, { text: "Print" }],
    ),
    example(
      "Big bulge",
      "Poke the wall",
      { bulge: 16, color: "oklch(0.72 0.16 60)" },
      [{ text: "Gently" }, { text: "Firmly" }, { text: "With a spoon" }],
    ),
    example(
      "Slow motion",
      "Take it slow",
      { speed: 0.2, color: "oklch(0.6 0.18 300)" },
      photo,
    ),
  ],
  props: [
    {
      name: "trigger",
      type: "ReactElement",
      description:
        "A button that opens the menu. The bubble comes out of it, screen readers use its text as the name of the menu, and the keyboard focus goes back to it.",
    },
    {
      name: "children",
      type: "ReactNode",
      control: "none",
      description:
        "A BubbleMenuItem for each action, and a BubbleMenuLine between groups. An item takes every button attribute, such as onClick and disabled.",
    },
    {
      name: "open",
      type: "boolean",
      description:
        "Opens and closes the menu, when you control it yourself. Use it with onOpenChange.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      updates: "open",
      description: "Called with true when the menu opens and false when it closes.",
    },
    {
      name: "side",
      type: '"bottom" | "top"',
      default: "bottom",
      description:
        "Where the menu opens. Below the button by default. It goes to the other side when there is no room.",
    },
    {
      name: "align",
      type: '"start" | "center" | "end"',
      default: "start",
      description: "Which edge of the button the menu lines up with. The start by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.62 0.16 255)",
      description:
        "Any CSS color for the bubble. Blue by default. Dark colors get a lighter tint, so the text stays easy to read.",
    },
    {
      name: "bulge",
      type: "number",
      default: 7,
      min: 0,
      max: 30,
      step: 1,
      description:
        "How far the wall bulges out beside the active item, in pixels. 7 by default; 0 keeps it still.",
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
        "Extra Tailwind classes for the menu, such as min-w-64.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description: "Every other div attribute is passed to the menu.",
    },
  ],
};
