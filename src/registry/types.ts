import type { ReactNode } from "react";

export type Example = {
  name: string;
  render: ReactNode;
};

export type Prop = {
  name: string;
  type: string;
  description: string;
};

export type ComponentEntry = {
  slug: string;
  name: string;
  description: string;
  category: string;
  /** File name inside `src/components/ui`. This is the file developers download. */
  file: string;
  /** Import statement and markup shown under "Usage". */
  usage: string;
  examples: Example[];
  props: Prop[];
};

export type NavItem = Pick<ComponentEntry, "slug" | "name" | "category">;
