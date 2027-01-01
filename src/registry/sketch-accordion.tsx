import {
  SketchAccordion,
  SketchAccordionItem,
} from "@/components/ui/sketch-accordion";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

type Item = { value: string; title: string; text: string; disabled?: boolean };

function example(name: string, props: PropValues, items: Item[]): Example {
  const values = items.map(({ value }) => value);
  return {
    name,
    props: { className: "max-w-lg", ...props },
    options: { defaultValue: values, value: values },
    render: (props) => (
      // From the top, so that the titles stay in place when an item opens.
      <div className="flex w-full justify-center self-start">
        <SketchAccordion {...props}>
          {items.map(({ text, ...item }) => (
            <SketchAccordionItem key={item.value} {...item}>
              {text}
            </SketchAccordionItem>
          ))}
        </SketchAccordion>
      </div>
    ),
    code: (attributes) => `import {
  SketchAccordion,
  SketchAccordionItem,
} from "@/components/ui/sketch-accordion";

${openTag("SketchAccordion", attributes)}
${items
  .map(
    ({ value, title, text, disabled }) =>
      `  <SketchAccordionItem value="${value}" title="${title}"${disabled ? " disabled" : ""}>
    ${text}
  </SketchAccordionItem>`,
  )
  .join("\n")}
</SketchAccordion>`,
  };
}

const bakery: Item[] = [
  {
    value: "bread",
    title: "When is the bread ready?",
    text: "The first loaves leave the oven at 7. The rye needs longer, so come after 9 for that one.",
  },
  {
    value: "order",
    title: "Can I order a cake?",
    text: "Yes, two days ahead. Tell us how many people will eat it and which flavors they like.",
  },
  {
    value: "dog",
    title: "Is my dog welcome?",
    text: "Very. There is a bowl of water by the door and a jar of biscuits on the counter.",
  },
];

export const sketchAccordion: ComponentEntry = {
  slug: "sketch-accordion",
  name: "Sketch accordion",
  description:
    "Hides details under their titles. An item drops open on a spring, the pen lines below it swing along, and a passing cursor strums them.",
  category: "Layout",
  file: "sketch-accordion.tsx",
  examples: [
    example("Default", { defaultValue: ["bread"] }, bakery),
    example(
      "Several open",
      {
        defaultValue: ["bread", "dog"],
        multiple: true,
        color: "oklch(0.6 0.118 185)",
      },
      bakery,
    ),
    example(
      "Large",
      { size: "lg", sag: 20, color: "oklch(0.65 0.2 350)" },
      bakery,
    ),
    example(
      "Slow motion",
      { speed: 0.2, sag: 22, color: "oklch(0.6 0.18 300)" },
      bakery,
    ),
    example(
      "Disabled item",
      { defaultValue: ["bread"], color: "oklch(0.62 0.16 255)" },
      bakery.map((item) =>
        item.value === "order" ? { ...item, disabled: true } : item,
      ),
    ),
  ],
  props: [
    {
      name: "defaultValue",
      type: "string[]",
      restartOn: (value) => value,
      description: "The items that are open at first. None by default.",
    },
    {
      name: "value",
      type: "string[]",
      description:
        "The open items, when you control the accordion yourself. Use it with onValueChange.",
    },
    {
      name: "onValueChange",
      type: "(value: string[]) => void",
      updates: "value",
      description: "Called with all open items when one opens or closes.",
    },
    {
      name: "multiple",
      type: "boolean",
      description:
        "Lets more than one item be open at the same time. Off by default, so that opening one closes the other.",
    },
    {
      name: "headingLevel",
      type: "number",
      default: 3,
      min: 2,
      max: 6,
      step: 1,
      description:
        "The heading level of the titles, from 2 to 6, so that they fit in the outline of your page. 3 by default. It does not change how they look.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the titles and the text. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.65 0.19 40)",
      description:
        "Any CSS color for the plus and minus signs. Orange by default. Pale colors get darker, so they stay easy to see.",
    },
    {
      name: "sag",
      type: "number",
      default: 14,
      min: 0,
      max: 40,
      step: 1,
      description:
        "How far the lines between the items bend, in pixels. 14 by default; 0 keeps them straight. They also stay straight for people who turn animations off.",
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
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the accordion, such as max-w-lg. It is as wide as its container by default.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description:
        "Every other div attribute is passed to the accordion. Set disabled on a SketchAccordionItem to keep it as it is.",
    },
  ],
};
