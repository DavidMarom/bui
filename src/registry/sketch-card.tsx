import {
  SketchCard,
  SketchCardContent,
  SketchCardDescription,
  SketchCardFooter,
  SketchCardHeader,
  SketchCardTitle,
} from "@/components/ui/sketch-card";
import { jsxText, openTag } from "./controls";
import type { ComponentEntry, Example } from "./types";

/** Writes the example's code. The `children` control replaces the example's content. */
function code(parts: string[], content: string): Example["code"] {
  return (attributes, { children }) => {
    const names = children === undefined ? ["SketchCard", ...parts] : ["SketchCard"];
    const list =
      names.length > 3 ? `{\n  ${names.join(",\n  ")},\n}` : `{ ${names.join(", ")} }`;
    return `import ${list} from "@/components/ui/sketch-card";

${openTag("SketchCard", attributes)}
${children === undefined ? content : `  ${jsxText(String(children))}`}
</SketchCard>`;
  };
}

export const sketchCard: ComponentEntry = {
  slug: "sketch-card",
  name: "Sketch card",
  description: 
    "Groups related content and actions inside a hand-drawn border. The cursor pushes the sentences along and makes the border wobble as it passes.",
  category: "Layout",
  file: "sketch-card.tsx",
  examples: [
    {
      name: "Default",
      props: { className: "w-full max-w-sm" },
      render: ({ children, ...props }) => (
        <SketchCard {...props}>
          {(children as string) ?? (
            <>
              <SketchCardHeader>
                <SketchCardTitle>Team plan</SketchCardTitle>
                <SketchCardDescription>For groups that work together</SketchCardDescription>
              </SketchCardHeader>
              <SketchCardContent>
                Everyone on the team shares one workspace, one bill and the same
                set of permissions.
              </SketchCardContent>
            </>
          )}
        </SketchCard>
      ),
      code: code(
        ["SketchCardContent", "SketchCardDescription", "SketchCardHeader", "SketchCardTitle"],
        `  <SketchCardHeader>
    <SketchCardTitle>Team plan</SketchCardTitle>
    <SketchCardDescription>For groups that work together</SketchCardDescription>
  </SketchCardHeader>
  <SketchCardContent>
    Everyone on the team shares one workspace, one bill and the same set of
    permissions.
  </SketchCardContent>`,
      ),
    },
    {
      name: "With footer",
      props: { className: "w-full max-w-sm" },
      render: ({ children, ...props }) => (
        <SketchCard {...props}>
          {(children as string) ?? (
            <>
              <SketchCardHeader>
                <SketchCardTitle>Weekly backup</SketchCardTitle>
                <SketchCardDescription>Runs every Sunday at 02:00</SketchCardDescription>
              </SketchCardHeader>
              <SketchCardContent>Backups are kept for 30 days.</SketchCardContent>
              <SketchCardFooter>
                <button
                  type="button"
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
                >
                  Edit schedule
                </button>
              </SketchCardFooter>
            </>
          )}
        </SketchCard>
      ),
      code: code(
        [
          "SketchCardContent",
          "SketchCardDescription",
          "SketchCardFooter",
          "SketchCardHeader",
          "SketchCardTitle",
        ],
        `  <SketchCardHeader>
    <SketchCardTitle>Weekly backup</SketchCardTitle>
    <SketchCardDescription>Runs every Sunday at 02:00</SketchCardDescription>
  </SketchCardHeader>
  <SketchCardContent>Backups are kept for 30 days.</SketchCardContent>
  <SketchCardFooter>
    <button
      type="button"
      className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
    >
      Edit schedule
    </button>
  </SketchCardFooter>`,
      ),
    },
  ],
  props: [
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.552 0.016 285.938)",
      description: "Any CSS color for the hand-drawn border. Grey by default.",
    },
    {
      name: "push",
      type: "number",
      default: 16,
      min: 0,
      max: 24,
      step: 1,
      description:
        "How far a passing cursor pushes the sentences, in pixels. A faster cursor pushes harder, up to this limit. 16 by default; 0 keeps them still. They also stay still for people who turn animations off.",
    },
    {
      name: "wobble",
      type: "number",
      default: 18,
      min: 0,
      max: 24,
      step: 1,
      description:
        "How far a passing cursor bends the border, in pixels, before it wobbles back. A faster cursor bends it further, up to this limit. 18 by default; 0 keeps it still. It also stays still for people who turn animations off.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes. End a class with ! to replace one of the component's own, such as bg-amber-100!",
    },
    {
      name: "children",
      type: "ReactNode",
      description:
        "Any content. Use SketchCardHeader, SketchCardTitle, SketchCardDescription, SketchCardContent and SketchCardFooter for the standard layout. The text in the footer does not move.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description: "Every other div attribute is passed to the root element.",
    },
  ],
};
