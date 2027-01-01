import {
  JellyTab,
  JellyTabList,
  JellyTabPanel,
  JellyTabs,
} from "@/components/ui/jelly-tabs";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

type Tab = { value: string; label: string; text: string; disabled?: boolean };

function example(
  name: string,
  label: string,
  props: PropValues,
  tabs: Tab[],
): Example {
  const values = tabs.map(({ value }) => value);
  return {
    name,
    props: { className: "max-w-md", ...props },
    options: { defaultValue: values, value: values },
    render: (props) => (
      <JellyTabs {...props}>
        <JellyTabList aria-label={label}>
          {tabs.map(({ value, label, disabled }) => (
            <JellyTab key={value} value={value} disabled={disabled}>
              {label}
            </JellyTab>
          ))}
        </JellyTabList>
        {tabs.map(({ value, text }) => (
          <JellyTabPanel key={value} value={value}>
            {text}
          </JellyTabPanel>
        ))}
      </JellyTabs>
    ),
    code: (attributes) => `import {
  JellyTab,
  JellyTabList,
  JellyTabPanel,
  JellyTabs,
} from "@/components/ui/jelly-tabs";

${openTag("JellyTabs", attributes)}
  <JellyTabList aria-label="${label}">
${tabs
  .map(
    ({ value, label, disabled }) =>
      `    <JellyTab value="${value}"${disabled ? " disabled" : ""}>${label}</JellyTab>`,
  )
  .join("\n")}
  </JellyTabList>
${tabs
  .map(
    ({ value, text }) => `  <JellyTabPanel value="${value}">
    ${text}
  </JellyTabPanel>`,
  )
  .join("\n")}
</JellyTabs>`,
  };
}

const trip: Tab[] = [
  {
    value: "plan",
    label: "Plan",
    text: "Three days by the sea, with one free afternoon.",
  },
  {
    value: "pack",
    label: "Pack",
    text: "Sunscreen, a good book and shoes that can get wet.",
  },
  {
    value: "go",
    label: "Go",
    text: "The train leaves at 8:40 from platform 2.",
  },
];

export const jellyTabs: ComponentEntry = {
  slug: "jelly-tabs",
  name: "Jelly tabs",
  description:
    "Switches between views in the same place. The jelly behind the open tab stretches over to the next one, bumps the labels on its way and splashes when it lands.",
  category: "Navigation",
  file: "jelly-tabs.tsx",
  examples: [
    example("Default", "Trip", { defaultValue: "plan" }, trip),
    example(
      "Large",
      "Menu",
      { defaultValue: "lunch", size: "lg", color: "oklch(0.7 0.18 350)" },
      [
        {
          value: "breakfast",
          label: "Breakfast",
          text: "Pancakes with berries, until 11.",
        },
        {
          value: "lunch",
          label: "Lunch",
          text: "Tomato soup with warm bread.",
        },
        {
          value: "dinner",
          label: "Dinner",
          text: "Fresh pasta, and whatever the garden gives us.",
        },
      ],
    ),
    example(
      "Slow motion",
      "Trip",
      { defaultValue: "plan", speed: 0.2, color: "oklch(0.72 0.14 300)" },
      trip,
    ),
    example(
      "No shine",
      "Trip",
      { defaultValue: "pack", shine: false, color: "oklch(0.76 0.15 60)" },
      trip,
    ),
    example(
      "Disabled tab",
      "Account",
      { defaultValue: "profile", color: "oklch(0.72 0.13 255)" },
      [
        {
          value: "profile",
          label: "Profile",
          text: "Your name and picture, as other people see them.",
        },
        {
          value: "team",
          label: "Team",
          text: "The people you work with.",
          disabled: true,
        },
        {
          value: "alerts",
          label: "Alerts",
          text: "Choose what we write to you about.",
        },
      ],
    ),
  ],
  props: [
    {
      name: "defaultValue",
      type: "string",
      restartOn: (value) => value,
      description: "The tab that is open at first. Set this or value.",
    },
    {
      name: "value",
      type: "string",
      description:
        "The open tab, when you control the tabs yourself. Use it with onValueChange.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      updates: "value",
      description: "Called with the value of the new tab when someone opens it.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the tabs and their text. Medium by default.",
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
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the tabs and their panels. End a class with ! to replace one of the component's own, such as gap-8!",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description:
        "Every other div attribute is passed to the outer element. JellyTabList needs an aria-label or aria-labelledby, so that screen readers can name the tabs. Set disabled on a JellyTab to turn it off.",
    },
  ],
};
