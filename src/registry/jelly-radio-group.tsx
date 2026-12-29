import {
  JellyRadio,
  JellyRadioGroup,
} from "@/components/ui/jelly-radio-group";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

type Option = { value: string; label: string; disabled?: boolean };

/** An example of a group with these options. */
function example(
  name: string,
  label: string,
  props: PropValues,
  options: Option[],
): Example {
  const values = options.map(({ value }) => value);
  return {
    name,
    props,
    options: { defaultValue: values, value: ["", ...values] },
    render: (props) => (
      <JellyRadioGroup {...props} aria-label={label}>
        {options.map(({ label, ...option }) => (
          <JellyRadio key={option.value} {...option}>
            {label}
          </JellyRadio>
        ))}
      </JellyRadioGroup>
    ),
    code: (attributes) => `import { JellyRadio, JellyRadioGroup } from "@/components/ui/jelly-radio-group";

${openTag("JellyRadioGroup", [...attributes, `aria-label="${label}"`])}
${options
  .map(
    ({ value, label, disabled }) =>
      `  <JellyRadio value="${value}"${disabled ? " disabled" : ""}>${label}</JellyRadio>`,
  )
  .join("\n")}
</JellyRadioGroup>`,
  };
}

export const jellyRadioGroup: ComponentEntry = {
  slug: "jelly-radio-group",
  name: "Jelly radio group",
  description:
    "Picks one option from a list. The filled circle shoots to the new choice, splashes and wobbles like jelly.",
  category: "Forms",
  file: "jelly-radio-group.tsx",
  examples: [
    example(
      "Default",
      "Flavor",
      { defaultValue: "strawberry" },
      [
        { value: "strawberry", label: "Strawberry" },
        { value: "lime", label: "Lime" },
        { value: "blueberry", label: "Blueberry" },
        { value: "mango", label: "Mango" },
        { value: "grape", label: "Grape" },
      ],
    ),
    example(
      "Horizontal",
      "Period",
      {
        defaultValue: "week",
        orientation: "horizontal",
        color: "oklch(0.6 0.2 5)",
      },
      [
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
        { value: "year", label: "Year" },
      ],
    ),
    example(
      "Large",
      "Size",
      {
        defaultValue: "medium",
        size: "lg",
        color: "oklch(0.58 0.19 295)",
        className: "gap-3",
      },
      [
        { value: "small", label: "Small" },
        { value: "medium", label: "Medium" },
        { value: "large", label: "Large" },
      ],
    ),
    example(
      "Slow motion",
      "Heat",
      { defaultValue: "low", speed: 0.2, color: "oklch(0.6 0.19 40)" },
      [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
      ],
    ),
    example(
      "No shine",
      "Contact",
      { defaultValue: "email", shine: false },
      [
        { value: "email", label: "Email" },
        { value: "phone", label: "Phone call" },
        { value: "text", label: "Text message" },
      ],
    ),
    example(
      "Disabled option",
      "Delivery",
      { defaultValue: "standard" },
      [
        { value: "standard", label: "Standard delivery" },
        {
          value: "express",
          label: "Express delivery (unavailable)",
          disabled: true,
        },
        { value: "pickup", label: "Pick up in store" },
      ],
    ),
  ],
  props: [
    {
      name: "defaultValue",
      type: "string",
      restartOn: (value) => value,
      description: "The option selected at first. Leave it out to start empty.",
    },
    {
      name: "value",
      type: "string",
      // React does not switch a mounted group between controlled and not controlled.
      restartOn: (value) => value === undefined,
      description:
        'The selected option, when you control the group yourself. Use "" for no selection.',
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      updates: "value",
      description: "Called with the new value when someone picks an option.",
    },
    {
      name: "name",
      type: "string",
      description: "The field name when the group is part of a form.",
    },
    {
      name: "orientation",
      type: '"vertical" | "horizontal"',
      default: "vertical",
      description: "The direction of the list. Vertical by default.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the circles and text. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.6 0.118 185)",
      description: "Any CSS color for the jelly. Teal by default. Pale colors get darker outlines, so they stay easy to see.",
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
      description:
        "Turns off the whole group. Set it on a JellyRadio to turn off one option.",
    },
    {
      name: "required",
      type: "boolean",
      description: "Makes a choice necessary before the form can be sent.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes. End a class with ! to replace one of the component's own, such as gap-6!",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description:
        "Every other div attribute is passed to the group. An aria-label or aria-labelledby is necessary, so that screen readers can name the group. Use aria-describedby to connect a hint or an error message.",
    },
  ],
};
