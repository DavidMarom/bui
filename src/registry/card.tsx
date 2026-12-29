import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { jsxText, openTag } from "./controls";
import type { ComponentEntry, Example } from "./types";

/** Writes the example's code. The `children` control replaces the example's content. */
function code(parts: string[], content: string): Example["code"] {
  return (attributes, { children }) => {
    const names = children === undefined ? ["Card", ...parts] : ["Card"];
    const list =
      names.length > 3 ? `{\n  ${names.join(",\n  ")},\n}` : `{ ${names.join(", ")} }`;
    return `import ${list} from "@/components/ui/card";

${openTag("Card", attributes)}
${children === undefined ? content : `  ${jsxText(String(children))}`}
</Card>`;
  };
}

export const card: ComponentEntry = {
  slug: "card",
  name: "Card",
  description: 
    "Groups related content and actions inside a hand-drawn border. The sentences lean toward the cursor.",
  category: "Layout",
  file: "card.tsx",
  examples: [
    {
      name: "Default",
      props: { className: "w-full max-w-sm" },
      render: ({ children, ...props }) => (
        <Card {...props}>
          {(children as string) ?? (
            <>
              <CardHeader>
                <CardTitle>Team plan</CardTitle>
                <CardDescription>For groups that work together</CardDescription>
              </CardHeader>
              <CardContent>
                Everyone on the team shares one workspace, one bill and the same
                set of permissions.
              </CardContent>
            </>
          )}
        </Card>
      ),
      code: code(
        ["CardContent", "CardDescription", "CardHeader", "CardTitle"],
        `  <CardHeader>
    <CardTitle>Team plan</CardTitle>
    <CardDescription>For groups that work together</CardDescription>
  </CardHeader>
  <CardContent>
    Everyone on the team shares one workspace, one bill and the same set of
    permissions.
  </CardContent>`,
      ),
    },
    {
      name: "With footer",
      props: { className: "w-full max-w-sm" },
      render: ({ children, ...props }) => (
        <Card {...props}>
          {(children as string) ?? (
            <>
              <CardHeader>
                <CardTitle>Weekly backup</CardTitle>
                <CardDescription>Runs every Sunday at 02:00</CardDescription>
              </CardHeader>
              <CardContent>Backups are kept for 30 days.</CardContent>
              <CardFooter>
                <button
                  type="button"
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
                >
                  Edit schedule
                </button>
              </CardFooter>
            </>
          )}
        </Card>
      ),
      code: code(
        [
          "CardContent",
          "CardDescription",
          "CardFooter",
          "CardHeader",
          "CardTitle",
        ],
        `  <CardHeader>
    <CardTitle>Weekly backup</CardTitle>
    <CardDescription>Runs every Sunday at 02:00</CardDescription>
  </CardHeader>
  <CardContent>Backups are kept for 30 days.</CardContent>
  <CardFooter>
    <button
      type="button"
      className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
    >
      Edit schedule
    </button>
  </CardFooter>`,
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
      name: "pull",
      type: "number",
      default: 12,
      min: 0,
      max: 24,
      step: 1,
      description:
        "How far the sentences lean toward the cursor, in pixels. 12 by default; 0 keeps them still. They also stay still for people who turn animations off.",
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
        "Any content. Use CardHeader, CardTitle, CardDescription, CardContent and CardFooter for the standard layout. The text in the footer does not lean.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description: "Every other div attribute is passed to the root element.",
    },
  ],
};
