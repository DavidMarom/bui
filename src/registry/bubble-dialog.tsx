import type { ReactNode } from "react";
import { BubbleDialog } from "@/components/ui/bubble-dialog";
import { jsxText, openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

const button =
  "min-h-11 rounded-full border border-zinc-500 bg-white px-5 font-medium text-zinc-900 hover:bg-zinc-100";

function example(
  name: string,
  trigger: string,
  actions: string[],
  props: PropValues,
): Example {
  return {
    name,
    props,
    render: ({ children, title, ...props }) => (
      <BubbleDialog
        {...props}
        title={title as ReactNode}
        trigger={
          <button type="button" className={button}>
            {trigger}
          </button>
        }
      >
        <p>{children as ReactNode}</p>
        <form method="dialog" className="mt-6 flex flex-wrap gap-3">
          {actions.map((action) => (
            <button key={action} className={button}>
              {action}
            </button>
          ))}
        </form>
      </BubbleDialog>
    ),
    code: (attributes, { children, title }) => {
      // The title is required, so the code shows it even when it is empty.
      const all = title === undefined ? ['title=""', ...attributes] : attributes;
      return `import { BubbleDialog } from "@/components/ui/bubble-dialog";

${openTag("BubbleDialog", [
  ...all,
  `trigger={
    <button
      type="button"
      className="${button}"
    >
      ${trigger}
    </button>
  }`,
])}
  <p>${jsxText(String(children ?? ""))}</p>
  <form method="dialog" className="mt-6 flex flex-wrap gap-3">
${actions
  .map(
    (action) => `    <button className="${button}">
      ${action}
    </button>`,
  )
  .join("\n")}
  </form>
</BubbleDialog>`;
    },
  };
}

export const bubbleDialog: ComponentEntry = {
  slug: "bubble-dialog",
  name: "Bubble dialog",
  description:
    "Asks for attention above the page. Its button blows it out as a big soap bubble that floats to the middle. Its border and text wobble as the cursor passes, and it bursts into drops when it closes.",
  category: "Overlays",
  file: "bubble-dialog.tsx",
  examples: [
    example("Default", "Open the bubble", ["Pop it"], {
      title: "Hello from inside a bubble",
      children:
        "Press Escape, click outside or use a button. It pops where you click.",
    }),
    example("Question", "Delete album", ["Keep it", "Delete"], {
      title: "Delete this album?",
      children: "The 48 photos in it go too. You can't get them back.",
      dismissible: false,
      color: "oklch(0.65 0.2 10)",
    }),
    example("Slow motion", "Take it slow", ["Pop it"], {
      title: "Watch it grow",
      children: "Then close it, and watch the hole run across.",
      speed: 0.2,
      color: "oklch(0.6 0.18 300)",
    }),
    example("No shine", "Show the recipe", ["Done"], {
      title: "Pancakes",
      children: "Two eggs, a cup of flour, a cup of milk. Rest, then fry.",
      shine: false,
      color: "oklch(0.72 0.16 60)",
    }),
  ],
  props: [
    {
      name: "title",
      type: "ReactNode",
      description:
        "What the dialog is about, in its heading. Screen readers announce it when the dialog opens.",
    },
    {
      name: "children",
      type: "ReactNode",
      description:
        'The content. It scrolls when it is taller than the screen. A button in a <form method="dialog"> closes the dialog.',
    },
    {
      name: "trigger",
      type: "ReactElement",
      description:
        "A button that opens the dialog. The bubble comes out of it, and the keyboard focus goes back to it. Leave it out when you open the dialog with open.",
    },
    {
      name: "open",
      type: "boolean",
      description:
        "Whether the dialog is open, when you control it yourself. Use it with onOpenChange.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      updates: "open",
      description: "Called when the dialog opens and when it closes.",
    },
    {
      name: "dismissible",
      type: "boolean",
      default: true,
      description:
        "Closes the dialog on a click outside it. On by default. When it is off, that click only makes the bubble wobble. Escape always closes it.",
    },
    {
      name: "closeLabel",
      type: "string",
      default: "Close",
      description:
        'What screen readers say for the button with the cross. "Close" by default.',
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
      name: "push",
      type: "number",
      default: 16,
      min: 0,
      max: 24,
      step: 1,
      description:
        "How far a passing cursor pushes the sentences, in pixels. A faster cursor pushes harder, up to this limit. 16 by default; 0 keeps them still. Buttons and fields always stay in place.",
    },
    {
      name: "wobble",
      type: "number",
      default: 18,
      min: 0,
      max: 24,
      step: 1,
      description:
        "How far a passing cursor bends the border, in pixels, before it wobbles back. 18 by default; 0 keeps it still. Both stay still for people who turn animations off.",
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
        "Extra Tailwind classes for the dialog. End a class with ! to replace one of the component's own, such as w-96!",
    },
    {
      name: "...props",
      type: 'ComponentProps<"dialog">',
      description: "Every other dialog attribute is passed to the dialog.",
    },
  ],
};
