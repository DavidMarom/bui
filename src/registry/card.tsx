import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ComponentEntry } from "./types";

export const card: ComponentEntry = {
  slug: "card",
  name: "Card",
  description: "Groups related content and actions in one bordered container.",
  category: "Layout",
  file: "card.tsx",
  usage: `import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

<Card>
  <CardHeader>
    <CardTitle>Team plan</CardTitle>
  </CardHeader>
  <CardContent>Everyone on the team shares one workspace.</CardContent>
</Card>`,
  examples: [
    {
      name: "Default",
      render: (
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Team plan</CardTitle>
            <CardDescription>For groups that work together</CardDescription>
          </CardHeader>
          <CardContent>
            Everyone on the team shares one workspace, one bill and the same
            set of permissions.
          </CardContent>
        </Card>
      ),
    },
    {
      name: "With footer",
      render: (
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Weekly backup</CardTitle>
            <CardDescription>Runs every Sunday at 02:00</CardDescription>
          </CardHeader>
          <CardContent>Backups are kept for 30 days.</CardContent>
          <CardFooter>
            <button
              type="button"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Edit schedule
            </button>
          </CardFooter>
        </Card>
      ),
    },
  ],
  props: [
    {
      name: "className",
      type: "string",
      description: "Extra classes, added after the component's own.",
    },
    {
      name: "children",
      type: "ReactNode",
      description:
        "Any content. Use CardHeader, CardTitle, CardDescription, CardContent and CardFooter for the standard layout.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description: "Every other div attribute is passed to the root element.",
    },
  ],
};
