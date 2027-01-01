import { SketchInput } from "@/components/ui/sketch-input";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

function example(name: string, props: PropValues): Example {
  return {
    name,
    props: { className: "max-w-sm", ...props },
    render: (props) => <SketchInput {...props} />,
    code: (attributes) => `import { SketchInput } from "@/components/ui/sketch-input";

${openTag("SketchInput", attributes).replace(/(\n?)>$/, (_, line) => (line ? "\n/>" : " />"))}`,
  };
}

export const sketchInput: ComponentEntry = {
  slug: "sketch-input",
  name: "Sketch input",
  description:
    "A text field in a hand-drawn box. Each letter drops onto the line and sends waves around the corners, and a new error shakes the whole field.",
  category: "Forms",
  file: "sketch-input.tsx",
  examples: [
    example("Default", {
      label: "Name your boat",
      placeholder: "Type something",
      hint: "Short names are easier to paint.",
    }),
    example("Large", {
      label: "Search recipes",
      placeholder: "Lemon cake",
      type: "search",
      size: "lg",
      wobble: 14,
      color: "oklch(0.65 0.2 350)",
    }),
    example("Error", {
      label: "Email",
      type: "email",
      defaultValue: "sam@example",
      error: "Add the end of the address, such as .com",
    }),
    example("Slow motion", {
      label: "Take it slow",
      placeholder: "Type one letter",
      size: "lg",
      wobble: 16,
      speed: 0.2,
      color: "oklch(0.6 0.18 300)",
    }),
    example("Still line", {
      label: "City",
      placeholder: "Lisbon",
      wobble: 0,
      color: "oklch(0.62 0.16 255)",
    }),
    example("Disabled", {
      label: "Username",
      defaultValue: "bubbles",
      hint: "You can't change your username.",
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
        "What is wrong and how to fix it. It replaces the hint, turns the lines red, and shakes the field when it appears.",
    },
    {
      name: "placeholder",
      type: "string",
      description:
        "An example of what to type. It disappears when someone types, so it does not replace the label.",
    },
    {
      name: "type",
      type: '"text" | "email" | "password" | "search" | "tel" | "url"',
      default: "text",
      description: "The type of text, as on every input. Text by default.",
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
      // React does not switch a mounted input between controlled and not controlled.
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
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the field and its text. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.65 0.19 40)",
      description:
        "Any CSS color for the line that the pen draws around the field when it has focus. Orange by default. Pale colors get a darker line, so it stays easy to see.",
    },
    {
      name: "wobble",
      type: "number",
      default: 9,
      min: 0,
      max: 30,
      step: 1,
      description:
        "How far a letter bends the line, in pixels. 9 by default; 0 keeps it still. It also stays still for people who turn animations off.",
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
        "Extra Tailwind classes for the field with its label, such as max-w-sm. It is as wide as its container by default.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"input">',
      description:
        "Every other input attribute is passed to the input, such as autoComplete or maxLength.",
    },
  ],
};
