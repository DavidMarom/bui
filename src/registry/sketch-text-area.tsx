import { SketchTextArea } from "@/components/ui/sketch-text-area";
import { jsxText, openTag } from "./controls";
import type { ComponentEntry, Example } from "./types";

/** Writes the example's code. The `children` control replaces the example's content. */
function code(content: string): Example["code"] {
  return (attributes, { children }) =>
    `import { SketchTextArea } from "@/components/ui/sketch-text-area";

${openTag("SketchTextArea", attributes)}
${children === undefined ? content : `  ${jsxText(String(children))}`}
</SketchTextArea>`;
}

export const sketchTextArea: ComponentEntry = {
  slug: "sketch-text-area",
  name: "Sketch text area",
  description:
    "An area for text and any other content, where the cursor pushes everything inside along and makes the border wobble as it passes. It displays content; it is not a field to type in.",
  category: "Layout",
  file: "sketch-text-area.tsx",
  examples: [
    {
      name: "Default",
      props: { className: "w-full max-w-md" },
      render: ({ children, ...props }) => (
        <SketchTextArea {...props}>
          {(children as string) ?? (
            <>
              <h3 className="text-lg font-semibold">Saturday hike</h3>
              <p>
                We meet at the north gate at 8:00. The path is steep at first,
                then flat along the river.
              </p>
              <ul className="list-disc pl-5">
                <li>Two liters of water</li>
                <li>A hat and sunscreen</li>
                <li>Lunch for the top</li>
              </ul>
              <button
                type="button"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
              >
                Join the hike
              </button>
            </>
          )}
        </SketchTextArea>
      ),
      code: code(`  <h3 className="text-lg font-semibold">Saturday hike</h3>
  <p>
    We meet at the north gate at 8:00. The path is steep at first, then flat
    along the river.
  </p>
  <ul className="list-disc pl-5">
    <li>Two liters of water</li>
    <li>A hat and sunscreen</li>
    <li>Lunch for the top</li>
  </ul>
  <button
    type="button"
    className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
  >
    Join the hike
  </button>`),
    },
    {
      name: "No border",
      props: { border: false, className: "w-full max-w-md" },
      render: ({ children, ...props }) => (
        <SketchTextArea {...props}>
          {(children as string) ?? (
            <>
              <p>
                The rain stopped just before noon. Everyone put their chairs
                back outside, and the square filled up again.
              </p>
              <p>Someone started to play the accordion.</p>
            </>
          )}
        </SketchTextArea>
      ),
      code: code(`  <p>
    The rain stopped just before noon. Everyone put their chairs back outside,
    and the square filled up again.
  </p>
  <p>Someone started to play the accordion.</p>`),
    },
  ],
  props: [
    {
      name: "border",
      type: "boolean",
      default: true,
      description: "Shows the hand-drawn border. On by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.552 0.016 285.938)",
      description:
        "Any CSS color for the hand-drawn border. Grey by default. It has no effect when the border is off.",
    },
    {
      name: "push",
      type: "number",
      default: 16,
      min: 0,
      max: 24,
      step: 1,
      description:
        "How far a passing cursor pushes the content, in pixels. A faster cursor pushes harder, up to this limit. 16 by default; 0 keeps it still. It also stays still for people who turn animations off.",
    },
    {
      name: "wobble",
      type: "number",
      default: 18,
      min: 0,
      max: 24,
      step: 1,
      description:
        "How far a passing cursor bends the border, in pixels, before it wobbles back. A faster cursor bends it further, up to this limit. 18 by default; 0 keeps it still. It also stays still for people who turn animations off. It has no effect when the border is off.",
    },
    {
      name: "className",
      type: "string",
      control: "classes",
      description:
        "Extra Tailwind classes. End a class with ! to replace one of the component's own, such as p-10!",
    },
    {
      name: "children",
      type: "ReactNode",
      description:
        "Any content, and all of it moves. Text moves sentence by sentence and lists item by item. Buttons, images and your own components each move as a whole.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description: "Every other div attribute is passed to the root element.",
    },
  ],
};
