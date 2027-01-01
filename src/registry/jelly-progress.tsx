import {
  ProgressDemo,
  progressButton,
} from "@/components/catalog/progress-demo";
import { JellyProgress } from "@/components/ui/jelly-progress";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

const selfClosing = (attributes: string[]) =>
  openTag("JellyProgress", attributes).replace(/(\n?)>$/, (_, line) =>
    line ? "\n/>" : " />",
  );

function example(name: string, label: string, props: PropValues): Example {
  return {
    name,
    props: { className: "max-w-md", ...props },
    render: (props) => <JellyProgress {...props} aria-label={label} />,
    code: (attributes) => `import { JellyProgress } from "@/components/ui/jelly-progress";

${selfClosing([...attributes, `aria-label="${label}"`])}`,
  };
}

/** An example with a button that adds to the value. */
function interactive(name: string, label: string, props: PropValues): Example {
  return {
    name,
    props,
    render: (props) => <ProgressDemo {...props} aria-label={label} />,
    code: (attributes, { value, max }) => {
      const others = attributes.filter((item) => !item.startsWith("value="));
      const tag = selfClosing(["value={value}", ...others, `aria-label="${label}"`]);
      const top = Number(max ?? 100);
      return `"use client";

import { useState } from "react";
import { JellyProgress } from "@/components/ui/jelly-progress";

export function Example() {
  const [value, setValue] = useState(${Number(value ?? 0)});
  const full = value >= ${top};

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6">
      ${tag.replaceAll("\n", "\n      ")}
      <button
        type="button"
        className="${progressButton}"
        onClick={() => setValue(full ? 0 : Math.min(${top}, value + ${top / 5}))}
      >
        {full ? "Start again" : "Add 20%"}
      </button>
    </div>
  );
}`;
    },
  };
}

export const jellyProgress: ComponentEntry = {
  slug: "jelly-progress",
  name: "Jelly progress",
  description:
    "Shows how much is done. Jelly surges through a hand-drawn tube, wobbles at each new value and hits the end when everything is ready.",
  category: "Feedback",
  file: "jelly-progress.tsx",
  examples: [
    interactive("Default", "Upload", { value: 40 }),
    interactive("Large", "Download", {
      value: 20,
      size: "lg",
      color: "oklch(0.65 0.2 350)",
    }),
    example("Unknown time", "Loading your photos", {
      size: "lg",
      color: "oklch(0.6 0.18 300)",
    }),
    interactive("Slow motion", "Backup", {
      value: 20,
      size: "lg",
      speed: 0.2,
      color: "oklch(0.65 0.19 40)",
    }),
    example("No shine", "Storage used", {
      value: 72,
      shine: false,
      color: "oklch(0.62 0.16 255)",
    }),
  ],
  props: [
    {
      name: "value",
      type: "number",
      min: 0,
      description:
        "How much is done, from 0 to max. Leave it out while nobody knows how long it takes: the jelly then goes from end to end.",
    },
    {
      name: "max",
      type: "number",
      default: 100,
      min: 1,
      description: "The value when everything is done. 100 by default.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The height of the tube. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.6 0.118 185)",
      description:
        "Any CSS color for the jelly. Teal by default. Pale colors get darker outlines, so they stay easy to see.",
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
        "Extra Tailwind classes for the tube, such as max-w-md. It is as wide as its container by default.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description:
        "Every other div attribute is passed to the tube. An aria-label or aria-labelledby is necessary, so that screen readers can name the progress. Use aria-valuetext when a percentage doesn't say enough, such as \"Step 2 of 5\".",
    },
  ],
};
