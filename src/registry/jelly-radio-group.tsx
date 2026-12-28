import {
  JellyRadio,
  JellyRadioGroup,
} from "@/components/ui/jelly-radio-group";
import type { ComponentEntry } from "./types";

export const jellyRadioGroup: ComponentEntry = {
  slug: "jelly-radio-group",
  name: "Jelly radio group",
  description:
    "Picks one option from a list. The filled circle shoots to the new choice, splashes and wobbles like jelly.",
  category: "Forms",
  file: "jelly-radio-group.tsx",
  usage: `import { JellyRadio, JellyRadioGroup } from "@/components/ui/jelly-radio-group";

<JellyRadioGroup name="size" defaultValue="medium" aria-label="Size">
  <JellyRadio value="small">Small</JellyRadio>
  <JellyRadio value="medium">Medium</JellyRadio>
  <JellyRadio value="large">Large</JellyRadio>
</JellyRadioGroup>`,
  examples: [
    {
      name: "Default",
      render: (
        <JellyRadioGroup defaultValue="strawberry" aria-label="Flavor">
          <JellyRadio value="strawberry">Strawberry</JellyRadio>
          <JellyRadio value="lime">Lime</JellyRadio>
          <JellyRadio value="blueberry">Blueberry</JellyRadio>
          <JellyRadio value="mango">Mango</JellyRadio>
          <JellyRadio value="grape">Grape</JellyRadio>
        </JellyRadioGroup>
      ),
    },
    {
      name: "Horizontal",
      render: (
        <JellyRadioGroup
          defaultValue="week"
          orientation="horizontal"
          color="oklch(0.6 0.2 5)"
          aria-label="Period"
        >
          <JellyRadio value="day">Day</JellyRadio>
          <JellyRadio value="week">Week</JellyRadio>
          <JellyRadio value="month">Month</JellyRadio>
          <JellyRadio value="year">Year</JellyRadio>
        </JellyRadioGroup>
      ),
    },
    {
      name: "Large",
      render: (
        <JellyRadioGroup
          defaultValue="medium"
          size="lg"
          color="oklch(0.58 0.19 295)"
          className="gap-3"
          aria-label="Size"
        >
          <JellyRadio value="small">Small</JellyRadio>
          <JellyRadio value="medium">Medium</JellyRadio>
          <JellyRadio value="large">Large</JellyRadio>
        </JellyRadioGroup>
      ),
    },
    {
      name: "Slow motion",
      render: (
        <JellyRadioGroup
          defaultValue="low"
          speed={0.2}
          color="oklch(0.6 0.19 40)"
          aria-label="Heat"
        >
          <JellyRadio value="low">Low</JellyRadio>
          <JellyRadio value="medium">Medium</JellyRadio>
          <JellyRadio value="high">High</JellyRadio>
        </JellyRadioGroup>
      ),
    },
    {
      name: "No shine",
      render: (
        <JellyRadioGroup defaultValue="email" shine={false} aria-label="Contact">
          <JellyRadio value="email">Email</JellyRadio>
          <JellyRadio value="phone">Phone call</JellyRadio>
          <JellyRadio value="text">Text message</JellyRadio>
        </JellyRadioGroup>
      ),
    },
    {
      name: "Disabled option",
      render: (
        <JellyRadioGroup defaultValue="standard" aria-label="Delivery">
          <JellyRadio value="standard">Standard delivery</JellyRadio>
          <JellyRadio value="express" disabled>
            Express delivery (unavailable)
          </JellyRadio>
          <JellyRadio value="pickup">Pick up in store</JellyRadio>
        </JellyRadioGroup>
      ),
    },
  ],
  props: [
    {
      name: "defaultValue",
      type: "string",
      description: "The option selected at first. Leave it out to start empty.",
    },
    {
      name: "value",
      type: "string",
      description:
        'The selected option, when you control the group yourself. Use "" for no selection.',
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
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
      description: "The direction of the list. Vertical by default.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      description: "The size of the circles and text. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      description: "Any CSS color for the jelly. Teal by default.",
    },
    {
      name: "speed",
      type: "number",
      description:
        "How fast the animation plays. 1 by default; 2 is twice as fast and 0.5 is half as fast.",
    },
    {
      name: "shine",
      type: "boolean",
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
      name: "...props",
      type: 'ComponentProps<"div">',
      description:
        "Every other div attribute is passed to the group. Give it an aria-label or aria-labelledby.",
    },
  ],
};
