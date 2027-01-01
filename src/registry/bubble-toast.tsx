import { ToastDemo, toastButton } from "@/components/catalog/toast-demo";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

/** The props below that belong to bubbleToast(), and not to the BubbleToaster. */
const own = ["message", "description", "urgent"];

function example(
  name: string,
  trigger: string,
  props: PropValues,
  action?: string,
): Example {
  return {
    name,
    props,
    render: ({ message, description, urgent, ...props }) => (
      <ToastDemo
        {...props}
        trigger={trigger}
        message={String(message ?? "")}
        options={{
          description: description as string,
          urgent: Boolean(urgent),
          action: action ? { label: action, onClick: () => {} } : undefined,
        }}
      />
    ),
    code: (attributes, { message, description, urgent }) => {
      const others = attributes.filter(
        (item) => !own.includes(item.split("=")[0]),
      );
      const options = [
        description && `description: ${JSON.stringify(description)}`,
        action &&
          `action: { label: ${JSON.stringify(action)}, onClick: () => { /* ${action}. */ } }`,
        urgent && "urgent: true",
      ].filter(Boolean);
      const text = JSON.stringify(message ?? "");
      const call = options.length
        ? `bubbleToast(${text}, {
${options.map((option) => `        ${option},\n`).join("")}      })`
        : `bubbleToast(${text})`;
      return `"use client";

import { bubbleToast, BubbleToaster } from "@/components/ui/bubble-toast";

// Put this once in the layout of your app:
${openTag("BubbleToaster", others).replace(/(\n?)>$/, (_, line) => (line ? "\n/>" : " />"))}

// Then blow a bubble from anywhere:
<button
  type="button"
  className="${toastButton}"
  onClick={() => ${call.replace(/\n {6}/g, "\n  ")}}
>
  ${trigger}
</button>`;
    },
  };
}

export const bubbleToast: ComponentEntry = {
  slug: "bubble-toast",
  name: "Bubble toast",
  description:
    "Short messages that float up from below as soap bubbles. They bump the older ones up, wobble as the cursor passes, and burst when you close them or when their time is over.",
  category: "Feedback",
  file: "bubble-toast.tsx",
  examples: [
    example("Default", "Save", { message: "Your changes are saved" }),
    example(
      "With a button",
      "Delete photo",
      {
        message: "Photo deleted",
        description: "It stays in the bin for 30 days.",
        color: "oklch(0.72 0.16 60)",
      },
      "Undo",
    ),
    example("Error", "Send", {
      message: "The message was not sent",
      description: "Check your connection, then try again.",
      urgent: true,
      duration: 0,
      color: "oklch(0.65 0.2 10)",
    }),
    example("At the top", "Blow a bubble", {
      message: "Up here!",
      position: "top",
      color: "oklch(0.65 0.13 185)",
    }),
    example("Slow motion", "Take it slow", {
      message: "Watch me float",
      speed: 0.25,
      color: "oklch(0.6 0.18 300)",
    }),
  ],
  props: [
    {
      name: "message",
      type: "ReactNode",
      description:
        "What the bubble says. It is the first argument of bubbleToast(), which you can call from anywhere.",
    },
    {
      name: "description",
      type: "ReactNode",
      description:
        "A second line with more about it. An option of bubbleToast(), in its second argument.",
    },
    {
      name: "action",
      type: "{ label: ReactNode; onClick: () => void }",
      description:
        "A button in the bubble, such as Undo. An option of bubbleToast(). A bubble with a button stays until someone closes it, unless you give it a duration.",
    },
    {
      name: "urgent",
      type: "boolean",
      description:
        "Screen readers say the message at once. Only for errors, because it stops what they were reading. An option of bubbleToast().",
    },
    {
      name: "position",
      type: '"top-left" | "top" | "top-right" | "bottom-left" | "bottom" | "bottom-right"',
      default: "bottom-right",
      description:
        "Where the bubbles go on the screen. The bottom right by default. This and the next ones are props of the BubbleToaster.",
    },
    {
      name: "duration",
      type: "number",
      default: 6000,
      min: 0,
      max: 60000,
      step: 500,
      description:
        "Milliseconds until a bubble pops by itself. 6000 by default; 0 keeps it until someone closes it. The clock stops while someone points at a bubble or has the keyboard focus in it. Also an option of bubbleToast().",
    },
    {
      name: "limit",
      type: "number",
      default: 4,
      min: 1,
      max: 10,
      step: 1,
      description: "One more bubble than this pops the oldest. 4 by default.",
    },
    {
      name: "closeLabel",
      type: "string",
      default: "Close",
      description: "The name of the close buttons, for screen readers.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.62 0.16 255)",
      description:
        "Any CSS color for the bubbles. Blue by default. Dark colors get a lighter tint, so the text stays easy to read. Also an option of bubbleToast(), for one bubble.",
    },
    {
      name: "push",
      type: "number",
      default: 12,
      min: 0,
      max: 40,
      step: 1,
      description:
        "How far a passing cursor pushes the text, in pixels. 12 by default; 0 keeps it still.",
    },
    {
      name: "wobble",
      type: "number",
      default: 14,
      min: 0,
      max: 40,
      step: 1,
      description:
        "How far a passing cursor bends the border, in pixels. 14 by default; 0 keeps it still.",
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
      description: "Shows the bright spots on the bubbles. On by default.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes for the area with the bubbles, such as p-10! for more space around them.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"section">',
      description:
        "Every other section attribute is passed to the area with the bubbles. Its aria-label is “Notifications” unless you set another.",
    },
  ],
};
