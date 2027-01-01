import {
  SketchTable,
  type SketchTableColumn,
} from "@/components/ui/sketch-table";
import { openTag } from "./controls";
import type { ComponentEntry, Example, PropValues } from "./types";

type Row = Record<string, string | number>;

function example(
  name: string,
  caption: string,
  props: PropValues,
  columns: SketchTableColumn<Row>[],
  rows: Row[],
): Example {
  const sorts = columns
    .filter(({ sortable }) => sortable)
    .flatMap(({ key }) => [key, `-${key}`]);
  const list = (items: object[]) =>
    items
      .map((item) => {
        const fields = Object.entries(item).map(
          ([key, value]) => `${key}: ${JSON.stringify(value)}`,
        );
        return `  { ${fields.join(", ")} },\n`;
      })
      .join("");
  return {
    name,
    props: { caption, className: "max-w-2xl", ...props },
    options: { defaultSort: sorts, sort: sorts },
    render: ({ caption, ...props }) => (
      <SketchTable
        {...props}
        caption={caption as string}
        columns={columns}
        rows={rows}
      />
    ),
    code: (attributes) => `import { SketchTable } from "@/components/ui/sketch-table";

const columns = [
${list(columns).replace(/align: "end"/g, 'align: "end" as const')}];

const rows = ${rows.length ? `[\n${list(rows)}]` : "[]"};

${openTag("SketchTable", [...attributes, "columns={columns}", "rows={rows}"]).replace(/>$/, " />").replace(/\n \/>$/, "\n/>")}`,
  };
}

const planets: Row[] = [
  { name: "Mercury", width: 4879, day: 4223, year: 88 },
  { name: "Venus", width: 12104, day: 2802, year: 225 },
  { name: "Earth", width: 12756, day: 24, year: 365 },
  { name: "Mars", width: 6792, day: 25, year: 687 },
  { name: "Jupiter", width: 142984, day: 10, year: 4331 },
  { name: "Neptune", width: 49528, day: 16, year: 59800 },
];

const planetColumns: SketchTableColumn<Row>[] = [
  { key: "name", header: "Planet", sortable: true },
  { key: "width", header: "Width in km", align: "end", sortable: true },
  { key: "day", header: "Day in hours", align: "end", sortable: true },
  { key: "year", header: "Year in days", align: "end", sortable: true },
];

const menuColumns: SketchTableColumn<Row>[] = [
  { key: "dish", header: "Dish", sortable: true },
  { key: "from", header: "Made with" },
  { key: "price", header: "Price in €", align: "end", sortable: true },
];

const menu: Row[] = [
  { dish: "Tomato soup", from: "Tomatoes, basil, cream", price: 7 },
  { dish: "Mushroom pie", from: "Mushrooms, thyme, pastry", price: 12 },
  { dish: "Lemon pasta", from: "Lemon, butter, parmesan", price: 11 },
  { dish: "Berry crumble", from: "Blueberries, oats, honey", price: 6 },
];

export const sketchTable: ComponentEntry = {
  slug: "sketch-table",
  name: "Sketch table",
  description:
    "Shows rows of data on hand-drawn lines. Sort a column and the rows whip to their new places, plucking every line that they cross.",
  category: "Data",
  file: "sketch-table.tsx",
  examples: [
    example("Default", "Planets", { defaultSort: "name" }, planetColumns, planets),
    example(
      "Large",
      "Menu",
      { defaultSort: "price", size: "lg", color: "oklch(0.65 0.2 350)" },
      menuColumns,
      menu,
    ),
    example(
      "Slow motion",
      "Planets",
      {
        defaultSort: "-width",
        speed: 0.2,
        sag: 14,
        color: "oklch(0.6 0.18 300)",
      },
      planetColumns,
      planets,
    ),
    example(
      "No border",
      "Menu",
      { border: false, defaultSort: "dish", color: "oklch(0.6 0.118 185)" },
      menuColumns,
      menu,
    ),
    example(
      "Empty",
      "Menu",
      { empty: "The kitchen is closed. Come back tomorrow." },
      menuColumns,
      [],
    ),
  ],
  props: [
    {
      name: "caption",
      type: "ReactNode",
      description: "The name of the table. It is required.",
    },
    {
      name: "hideCaption",
      type: "boolean",
      description:
        "Hides the caption. Screen readers still read it. Off by default.",
    },
    {
      name: "columns",
      type: "SketchTableColumn<Row>[]",
      description:
        "The columns. Each has a key, which is the property of the row to show, and a header. Optional: sortable, align (\"end\" for numbers), render to draw the cell yourself, and sortValue to sort by something else. The first column names the rows for screen readers.",
    },
    {
      name: "rows",
      type: "Row[]",
      description: "The data, as an array of objects.",
    },
    {
      name: "rowKey",
      type: "(row: Row) => Key",
      control: "none",
      description:
        "Gives a key that stays with a row, such as its id. Set it when you add, remove or filter rows, so that the right ones move.",
    },
    {
      name: "defaultSort",
      type: "string",
      restartOn: (value) => value,
      description:
        "The key of the column that is sorted at first. Put a minus in front for descending, such as -price. Without it, the rows keep the order you give.",
    },
    {
      name: "sort",
      type: "string",
      description:
        "The sorted column, when you control it yourself. Use it with onSortChange.",
    },
    {
      name: "onSortChange",
      type: "(sort: string) => void",
      updates: "sort",
      description: "Called with the new sorting when someone clicks a header.",
    },
    {
      name: "empty",
      type: "ReactNode",
      default: "Nothing here yet.",
      description: "What to show when there are no rows.",
    },
    {
      name: "size",
      type: '"md" | "lg"',
      default: "md",
      description: "The size of the text and the cells. Medium by default.",
    },
    {
      name: "color",
      type: "string",
      control: "color",
      default: "oklch(0.65 0.19 40)",
      description:
        "Any CSS color for the mark and the arrow of the sorted column. Orange by default. Pale colors get darker, so they stay easy to see.",
    },
    {
      name: "border",
      type: "boolean",
      default: true,
      description: "Draws a pen line around the table. On by default.",
    },
    {
      name: "sag",
      type: "number",
      default: 9,
      min: 0,
      max: 30,
      step: 1,
      description:
        "How far the lines between the rows bend, in pixels. 9 by default; 0 keeps them straight. They also stay straight for people who turn animations off.",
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
        "Extra Tailwind classes for the table and its caption, such as max-w-2xl. It is as wide as its container by default.",
    },
    {
      name: "...props",
      type: 'ComponentProps<"div">',
      description: "Every other div attribute is passed to the outer element.",
    },
  ],
};
