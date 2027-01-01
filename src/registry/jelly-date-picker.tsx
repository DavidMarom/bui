import { JellyDatePicker } from "@/components/ui/jelly-date-picker";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

function example(name: string, props: PropValues, noWeekends = false): Example {
  return {
    name,
    props: { className: "max-w-xs", ...props },
    options: {
      locale: ["en-US", "en-GB", "de", "es", "fr", "he", "ja"],
    },
    render: (props) => (
      <JellyDatePicker
        {...props}
        isDateDisabled={noWeekends ? isWeekend : undefined}
      />
    ),
    code: (attributes) => {
      const all = noWeekends
        ? [...attributes, "isDateDisabled={isWeekend}"]
        : attributes;
      return `import { JellyDatePicker } from "@/components/ui/jelly-date-picker";

${noWeekends ? weekendCode : ""}${openTag("JellyDatePicker", all).replace(/(\n?)>$/, (_, line) => (line ? "\n/>" : " />"))}`;
    },
  };
}

function isWeekend(date: string) {
  return [0, 6].includes(new Date(date).getUTCDay());
}

const weekendCode = `function isWeekend(date: string) {
  return [0, 6].includes(new Date(date).getUTCDay());
}

`;

export const jellyDatePicker: ComponentEntry = {
  slug: "jelly-date-picker",
  name: "Jelly date picker",
  description:
    "Chooses a date from a calendar that drops out of the field. A drop of jelly leaps to the day you point at and shoves the numbers on its way, and the weeks slide in one after the other when you turn the page.",
  category: "Forms",
  file: "jelly-date-picker.tsx",
  examples: [
    example("Default", { label: "Delivery date" }),
    example("Large", {
      label: "Party",
      defaultValue: "2027-06-18",
      format: "full",
      size: "lg",
      color: "oklch(0.7 0.18 350)",
      className: "max-w-sm",
    }),
    example("Birthday", {
      label: "Date of birth",
      hint: "Press the month to jump to another year.",
      defaultValue: "1994-08-23",
      min: "1900-01-01",
      max: "2026-12-31",
      color: "oklch(0.72 0.13 255)",
    }),
    example(
      "No weekends",
      {
        label: "Appointment",
        hint: "We are open from Monday to Friday.",
        defaultValue: "2027-03-10",
        min: "2027-03-03",
        max: "2027-05-28",
        weekStart: "monday",
        color: "oklch(0.76 0.15 60)",
      },
      true,
    ),
    example("Error", {
      label: "Delivery date",
      error: "Pick a date, so that we know when to come.",
    }),
    example("Slow motion", {
      label: "Take it slow",
      defaultValue: "2027-02-14",
      speed: 0.2,
      color: "oklch(0.72 0.14 300)",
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
        "What is wrong and how to fix it. It replaces the hint and turns the line red.",
    },
    {
      name: "placeholder",
      type: "string",
      default: "Pick a date",
      description: "What the field says while there is no date.",
    },
    {
      name: "defaultValue",
      type: "string",
      restartOn: (value) => value,
      description: "The date at first, as YYYY-MM-DD. Nothing by default.",
    },
    {
      name: "value",
      type: "string",
      description:
        "The date as YYYY-MM-DD, when you control the picker yourself. Use it with onValueChange.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      updates: "value",
      description:
        "Called with the new date as YYYY-MM-DD, or with an empty string when someone clears it.",
    },
    {
      name: "min",
      type: "string",
      description: "The first date that people can choose, as YYYY-MM-DD.",
    },
    {
      name: "max",
      type: "string",
      description: "The last date that people can choose, as YYYY-MM-DD.",
    },
    {
      name: "isDateDisabled",
      type: "(date: string) => boolean",
      control: "none",
      description:
        "Turns off single days, such as weekends or holidays. It gets each date as YYYY-MM-DD and returns true for a day that nobody can choose.",
    },
    {
      name: "locale",
      type: "string",
      default: "en-US",
      description:
        "The language of the dates, such as en-GB or he. American English by default.",
    },
    {
      name: "format",
      type: '"full" | "long" | "medium" | "short"',
      default: "long",
      description:
        "How the field writes the date, from Friday, June 18, 2027 to 6/18/27. Long by default.",
    },
    {
      name: "weekStart",
      type: '"sunday" | "monday" | "saturday"',
      default: "sunday",
      description: "The first day of the week. Sunday by default.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description:
        "The size of the field, the calendar and their text. Medium by default.",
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
      description:
        "Makes a date necessary before the form can be sent, and hides the Clear button.",
    },
    {
      name: "requiredMessage",
      type: "string",
      default: "Pick a date.",
      description: "The error when someone sends the form without a date.",
    },
    {
      name: "name",
      type: "string",
      description:
        "The field name when the picker is part of a form. The form gets the date as YYYY-MM-DD.",
    },
    {
      name: "todayLabel",
      type: "string",
      default: "Today",
      description: "The text of the button that chooses today.",
    },
    {
      name: "clearLabel",
      type: "string",
      default: "Clear",
      description: "The text of the button that removes the date.",
    },
    {
      name: "previousLabel",
      type: "string",
      default: "Previous",
      description:
        "The name of the back arrow for screen readers. They hear the month or year it goes to after it.",
    },
    {
      name: "nextLabel",
      type: "string",
      default: "Next",
      description:
        "The name of the forward arrow for screen readers. They hear the month or year it goes to after it.",
    },
    {
      name: "zoomLabel",
      type: "string",
      default: "choose another",
      description:
        "What screen readers say after the month or year at the top, which opens a list of months or years.",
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
