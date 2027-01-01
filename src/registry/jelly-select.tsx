import {
  JellySelect,
  type JellySelectOption,
} from "@/components/ui/jelly-select";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

type Option = JellySelectOption & { label: string };

function example(name: string, props: PropValues, options: Option[]): Example {
  const values = options.map(({ value }) => value);
  const list = options
    .map((option) => {
      const fields = Object.entries(option).map(
        ([key, value]) => `${key}: ${JSON.stringify(value)}`,
      );
      return `  { ${fields.join(", ")} },\n`;
    })
    .join("");
  return {
    name,
    props: { className: "max-w-xs", ...props },
    options: { defaultValue: ["", ...values], value: ["", ...values] },
    render: (props) => <JellySelect {...props} options={options} />,
    code: (attributes) => `import { JellySelect } from "@/components/ui/jelly-select";

const options = [
${list}];

${openTag("JellySelect", [...attributes, "options={options}"]).replace(/(\n?)>$/, (_, line) => (line ? "\n/>" : " />"))}`,
  };
}

const flavors: Option[] = [
  { value: "lemon", label: "Lemon" },
  { value: "strawberry", label: "Strawberry" },
  { value: "pistachio", label: "Pistachio" },
  { value: "hazelnut", label: "Hazelnut" },
  { value: "mango", label: "Mango" },
];

const cities: Option[] = [
  "Amsterdam",
  "Athens",
  "Barcelona",
  "Berlin",
  "Copenhagen",
  "Dublin",
  "Helsinki",
  "Lisbon",
  "London",
  "Madrid",
  "Oslo",
  "Paris",
  "Prague",
  "Rome",
  "Stockholm",
  "Vienna",
].map((city) => ({ value: city.toLowerCase(), label: city }));

export const jellySelect: ComponentEntry = {
  slug: "jelly-select",
  name: "Jelly select",
  description:
    "Chooses one option from a list that drops out of the field. A piece of jelly slides to the option you point at and knocks the ones it passes, and your choice lands in the field with a splash.",
  category: "Forms",
  file: "jelly-select.tsx",
  examples: [
    example(
      "Default",
      { label: "Ice cream", placeholder: "Pick a flavor" },
      flavors,
    ),
    example(
      "Large",
      {
        label: "Ice cream",
        defaultValue: "strawberry",
        size: "lg",
        color: "oklch(0.7 0.18 350)",
      },
      flavors,
    ),
    example(
      "Long list",
      {
        label: "City",
        hint: "Type a letter to jump to a city.",
        defaultValue: "lisbon",
        color: "oklch(0.72 0.13 255)",
      },
      cities,
    ),
    example(
      "Disabled option",
      {
        label: "Table",
        placeholder: "Choose a table",
        color: "oklch(0.76 0.15 60)",
      },
      [
        { value: "window", label: "By the window", disabled: true },
        { value: "garden", label: "In the garden" },
        { value: "bar", label: "At the bar" },
      ],
    ),
    example(
      "Error",
      {
        label: "Ice cream",
        placeholder: "Pick a flavor",
        error: "Pick a flavor, so that we can start scooping.",
      },
      flavors,
    ),
    example(
      "Slow motion",
      {
        label: "Take it slow",
        defaultValue: "lemon",
        speed: 0.2,
        color: "oklch(0.72 0.14 300)",
      },
      flavors,
    ),
  ],
  props: [
    {
      name: "options",
      type: "JellySelectOption[]",
      description:
        "The choices. Each has a value, a label that people read, and disabled when nobody can choose it.",
    },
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
        "What is wrong and how to fix it. It replaces the hint and turns the line red.",
    },
    {
      name: "placeholder",
      type: "string",
      default: "Choose one",
      description: "What the field says while nothing is chosen.",
    },
    {
      name: "defaultValue",
      type: "string",
      restartOn: (value) => value,
      description: "The value chosen at first. Nothing by default.",
    },
    {
      name: "value",
      type: "string",
      description:
        "The chosen value, when you control the select yourself. Use it with onValueChange.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      updates: "value",
      description: "Called with the new value when someone chooses an option.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the field, the list and their text. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.6 0.118 185)",
      description:
        "Any CSS color for the jelly. Teal by default. Dark colors get a lighter jelly, so the text on it stays easy to read.",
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
      description: "Turns off the field, so that nobody can change it.",
    },
    {
      name: "required",
      type: "boolean",
      description: "Makes a choice necessary before the form can be sent.",
    },
    {
      name: "requiredMessage",
      type: "string",
      default: "Choose an option.",
      description: "The error when someone sends the form without a choice.",
    },
    {
      name: "name",
      type: "string",
      description: "The field name when the select is part of a form.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the field with its label, such as max-w-xs. It is as wide as its container by default.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"button">',
      description:
        "Every other button attribute is passed to the field, such as aria-label or autoFocus.",
    },
  ],
};
