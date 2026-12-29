import {
  JellyCheckbox,
  JellyCheckboxGroup,
} from "@/components/ui/jelly-checkbox-group";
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
    options: { defaultValue: values, value: values },
    render: (props) => (
      <JellyCheckboxGroup {...props} aria-label={label}>
        {options.map(({ label, ...option }) => (
          <JellyCheckbox key={option.value} {...option}>
            {label}
          </JellyCheckbox>
        ))}
      </JellyCheckboxGroup>
    ),
    code: (attributes) => `import { JellyCheckbox, JellyCheckboxGroup } from "@/components/ui/jelly-checkbox-group";

${openTag("JellyCheckboxGroup", [...attributes, `aria-label="${label}"`])}
${options
  .map(
    ({ value, label, disabled }) =>
      `  <JellyCheckbox value="${value}"${disabled ? " disabled" : ""}>${label}</JellyCheckbox>`,
  )
  .join("\n")}
</JellyCheckboxGroup>`,
  };
}

export const jellyCheckboxGroup: ComponentEntry = {
  slug: "jelly-checkbox-group",
  name: "Jelly checkbox group",
  description:
    "Picks any number of options from a list. Each new choice splits off the nearest checked box as a drop of jelly, and flies back when you uncheck it.",
  category: "Forms",
  file: "jelly-checkbox-group.tsx",
  examples: [
    example("Default", "Toppings", { defaultValue: ["strawberry"] }, [
      { value: "strawberry", label: "Strawberry" },
      { value: "lime", label: "Lime" },
      { value: "blueberry", label: "Blueberry" },
      { value: "mango", label: "Mango" },
      { value: "grape", label: "Grape" },
    ]),
    example(
      "Horizontal",
      "Days",
      {
        defaultValue: ["monday", "thursday"],
        orientation: "horizontal",
        color: "oklch(0.6 0.2 5)",
      },
      [
        { value: "monday", label: "Mon" },
        { value: "tuesday", label: "Tue" },
        { value: "wednesday", label: "Wed" },
        { value: "thursday", label: "Thu" },
        { value: "friday", label: "Fri" },
      ],
    ),
    example(
      "Large",
      "Extras",
      {
        defaultValue: ["gift"],
        size: "lg",
        color: "oklch(0.58 0.19 295)",
        className: "gap-3",
      },
      [
        { value: "gift", label: "Gift wrap" },
        { value: "card", label: "Greeting card" },
        { value: "ribbon", label: "Ribbon" },
      ],
    ),
    example(
      "Slow motion",
      "Spices",
      {
        defaultValue: ["pepper"],
        speed: 0.2,
        color: "oklch(0.6 0.19 40)",
      },
      [
        { value: "pepper", label: "Pepper" },
        { value: "paprika", label: "Paprika" },
        { value: "chili", label: "Chili" },
      ],
    ),
    example(
      "No shine",
      "Notifications",
      { defaultValue: ["email"], shine: false },
      [
        { value: "email", label: "Email" },
        { value: "phone", label: "Phone call" },
        { value: "text", label: "Text message" },
      ],
    ),
    example(
      "Disabled option",
      "Cookies",
      { defaultValue: ["necessary"] },
      [
        {
          value: "necessary",
          label: "Necessary (always on)",
          disabled: true,
        },
        { value: "statistics", label: "Statistics" },
        { value: "marketing", label: "Marketing" },
      ],
    ),
  ],
  props: [
    {
      name: "defaultValue",
      type: "string[]",
      restartOn: (value) => value,
      description: "The options checked at first. Leave it out to start empty.",
    },
    {
      name: "value",
      type: "string[]",
      // React does not switch a mounted group between controlled and not controlled.
      restartOn: (value) => value === undefined,
      description:
        "The checked options, when you control the group yourself. Use [] for none.",
    },
    {
      name: "onValueChange",
      type: "(value: string[]) => void",
      updates: "value",
      description:
        "Called with all the checked values when someone checks or unchecks an option.",
    },
    {
      name: "name",
      type: "string",
      description:
        "The field name when the group is part of a form. Each checked box sends its own value, so read them with formData.getAll(name).",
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
      description: "The size of the boxes and text. Medium by default.",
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
        "Turns off the whole group. Set it on a JellyCheckbox to turn off one option.",
    },
    {
      name: "required",
      type: "boolean",
      description:
        "Makes at least one checked box necessary before the form can be sent. Say so in the label or a hint too, because screen readers don't announce it.",
    },
    {
      name: "requiredMessage",
      type: "string",
      default: "Choose at least one option.",
      description: "What the browser says when nothing is checked in a required group.",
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
