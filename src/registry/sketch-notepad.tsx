import { SketchNotepad } from "@/components/ui/sketch-notepad";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

function example(name: string, props: PropValues): Example {
  return {
    name,
    props: { className: "max-w-md", ...props },
    render: (props) => <SketchNotepad {...props} />,
    code: (attributes) => `import { SketchNotepad } from "@/components/ui/sketch-notepad";

${openTag("SketchNotepad", attributes).replace(/(\n?)>$/, (_, line) => (line ? "\n/>" : " />"))}`,
  };
}

export const sketchNotepad: ComponentEntry = {
  slug: "sketch-notepad",
  name: "Sketch notepad",
  description:
    "A textarea for longer text, on ruled paper. Each letter drops onto its line like a weight on a string, a passing cursor strums the lines and bends the border, and the page grows as you write.",
  category: "Forms",
  file: "sketch-notepad.tsx",
  examples: [
    example("Default", {
      label: "Postcard",
      placeholder: "Dear grandma,",
      hint: "Press Enter to add lines, and the card grows.",
    }),
    example("Large", {
      label: "Shopping list",
      defaultValue: "Lemons\nFlour\nButter, the good one",
      size: "lg",
      wobble: 14,
      color: "oklch(0.65 0.2 350)",
    }),
    example("Error", {
      label: "What happened?",
      defaultValue: "It broke",
      error: "Write a little more, such as what you did just before.",
    }),
    example("No lines", {
      label: "Message",
      placeholder: "Say hello",
      ruled: false,
      color: "oklch(0.62 0.16 255)",
    }),
    example("Slow motion", {
      label: "Take it slow",
      placeholder: "Type one letter",
      wobble: 16,
      speed: 0.2,
      color: "oklch(0.6 0.18 300)",
    }),
    example("Disabled", {
      label: "Your review",
      defaultValue: "Lovely soup. We will be back.",
      hint: "You can't change a review after you send it.",
      rows: 2,
      disabled: true,
    }),
  ],
  props: [
    {
      name: "label",
      type: "ReactNode",
      description:
        "The name of the field, above it. A field without a label needs an aria-label.",
    },
    {
      name: "hint",
      type: "ReactNode",
      description: "Help below the field. Screen readers read it after the label.",
    },
    {
      name: "error",
      type: "ReactNode",
      description:
        "What is wrong and how to fix it. It replaces the hint, turns the border red, and shakes the page when it appears.",
    },
    {
      name: "placeholder",
      type: "string",
      description:
        "An example of what to type. It disappears when someone types, so it does not replace the label.",
    },
    {
      name: "defaultValue",
      type: "string",
      restartOn: (value) => value,
      description: "The text at first.",
    },
    {
      name: "value",
      type: "string",
      // React does not switch a mounted textarea between controlled and not controlled.
      restartOn: (value) => value === undefined,
      description:
        "The text, when you control the field yourself. Use it with onValueChange.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      updates: "value",
      description: "Called with the new text on each change.",
    },
    {
      name: "rows",
      type: "number",
      default: 4,
      min: 1,
      max: 20,
      step: 1,
      description: "The height at first, in lines of text. 4 by default.",
    },
    {
      name: "maxRows",
      type: "number",
      default: 10,
      min: 1,
      max: 40,
      step: 1,
      description:
        "The page grows with the text up to this many lines, and then it scrolls. 10 by default. Set it to the same number as rows for a fixed height.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the text and its lines. Medium by default.",
    },
    {
      name: "ruled",
      type: "boolean",
      default: true,
      description:
        "Shows the lines under the text. On by default. Without them, letters land on the border.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.65 0.19 40)",
      description:
        "Any CSS color for the ruled lines, and for the line that the pen draws around the field when it has focus. Orange by default. Pale colors get a darker line, so it stays easy to see.",
    },
    {
      name: "wobble",
      type: "number",
      default: 9,
      min: 0,
      max: 30,
      step: 1,
      description:
        "How far a letter or a passing cursor bends the lines, in pixels. 9 by default; 0 keeps them still. They also stay still for people who turn animations off.",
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
      description: "Turns off the field, so that nobody can change it.",
    },
    {
      name: "required",
      type: "boolean",
      description: "Makes the field necessary before the form can be sent.",
    },
    {
      name: "name",
      type: "string",
      description: "The field name when the field is part of a form.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the field with its label, such as max-w-md. It is as wide as its container by default.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"textarea">',
      description:
        "Every other textarea attribute is passed to the textarea, such as maxLength or autoComplete.",
    },
  ],
};
