import type { ReactNode } from "react";

export type PropValue = string | number | boolean | string[];

/** Prop values set by an example or in the controls. A missing prop uses its default. */
export type PropValues = Record<string, PropValue | undefined>;

export type Example = {
  name: string;
  /** The values the controls start with. */
  props?: PropValues;
  /** Choices for string and string[] props that only accept values from this example. */
  options?: Record<string, string[]>;
  /** Spread the props on the component, so that the controls can change them. */
  render: (props: Record<string, unknown>) => ReactNode;
  /** The import and markup for this example. `attributes` are the props that differ from their defaults, as JSX. */
  code: (attributes: string[], values: PropValues) => string;
};

export type ControlType =
  | "toggle"
  | "text"
  | "number"
  | "select"
  | "many"
  | "color"
  | "classes"
  | "event"
  /** For a function that is not an event, such as one that gives a key. */
  | "none";

export type Prop = {
  name: string;
  /** The TypeScript type. It also decides which control the prop gets: see controls.ts. */
  type: string;
  description: string;
  default?: PropValue;
  /** Replaces the control that `type` gives. */
  control?: ControlType;
  min?: number;
  max?: number;
  step?: number;
  /** For an event: the prop that takes the event's value when that prop is set. */
  updates?: string;
  /** The preview starts again when this result changes, for props that are only read at first. */
  restartOn?: (value: PropValue | undefined) => unknown;
};

export type ComponentEntry = {
  slug: string;
  name: string;
  description: string;
  category: string;
  /** File name inside `src/components/ui`. This is the file developers download. */
  file: string;
  examples: Example[];
  props: Prop[];
};

export type NavItem = Pick<ComponentEntry, "slug" | "name" | "category">;
