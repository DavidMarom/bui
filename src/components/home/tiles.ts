import type { ComponentEntry, PropValues } from "@/registry/types";

export type Tile = {
  slug: string;
  /** The name of the example to show. The first one when it is not set. */
  example?: string;
  /** Replaces some of the example's props. */
  props?: PropValues;
  width: string;
  /** The hue of the background. */
  hue: number;
};

/** In this order every row is full. */
const tiles: Tile[] = [
  { slug: "bubble-button", example: "Large", width: "lg:col-span-7", hue: 350 },
  {
    slug: "jelly-switch",
    example: "Large",
    props: { defaultChecked: true },
    width: "lg:col-span-5",
    hue: 295,
  },
  { slug: "jelly-tabs", width: "lg:col-span-5", hue: 185 },
  { slug: "sketch-accordion", width: "lg:col-span-7", hue: 45 },
  { slug: "jelly-select", width: "lg:col-span-5", hue: 185 },
  {
    slug: "sketch-notepad",
    props: { color: "oklch(0.62 0.16 255)" },
    width: "lg:col-span-7",
    hue: 255,
  },
  { slug: "jelly-checkbox-group", width: "lg:col-span-4", hue: 185 },
  { slug: "sketch-text-area", width: "lg:col-span-8", hue: 95 },
  {
    slug: "sketch-slider",
    example: "Large",
    props: { color: "oklch(0.65 0.19 40)", className: "max-w-lg" },
    width: "lg:col-span-8",
    hue: 45,
  },
  {
    slug: "jelly-radio-group",
    example: "Large",
    props: { color: "oklch(0.62 0.16 255)" },
    width: "lg:col-span-4",
    hue: 255,
  },
  { slug: "sketch-table", width: "lg:col-span-12", hue: 140 },
  {
    slug: "jelly-pagination",
    props: { color: "oklch(0.7 0.18 350)" },
    width: "lg:col-span-6",
    hue: 350,
  },
  { slug: "bubble-menu", width: "lg:col-span-3", hue: 255 },
  {
    slug: "bubble-toast",
    props: { color: "oklch(0.72 0.16 60)" },
    width: "lg:col-span-3",
    hue: 45,
  },
  { slug: "sketch-input", width: "lg:col-span-4", hue: 95 },
  {
    slug: "jelly-progress",
    props: { color: "oklch(0.6 0.18 300)" },
    width: "lg:col-span-4",
    hue: 295,
  },
  { slug: "bubble-dialog", width: "lg:col-span-4", hue: 255 },
  {
    slug: "jelly-date-picker",
    props: { color: "oklch(0.72 0.14 300)" },
    width: "lg:col-span-4",
    hue: 295,
  },
  { slug: "sketch-card", width: "lg:col-span-5", hue: 140 },
  {
    slug: "bubble-tooltip",
    props: { color: "oklch(0.65 0.2 350)" },
    width: "lg:col-span-3",
    hue: 350,
  },
];

/** A tile for each component. Those without one above come last, at half width. */
export function getTiles(components: ComponentEntry[]): Tile[] {
  const known = new Set(tiles.map(({ slug }) => slug));
  const slugs = new Set(components.map(({ slug }) => slug));
  return [
    ...tiles.filter(({ slug }) => slugs.has(slug)),
    ...components
      .filter(({ slug }) => !known.has(slug))
      .map(({ slug }) => ({ slug, width: "lg:col-span-6", hue: 255 })),
  ];
}
