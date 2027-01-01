import type {
  ComponentEntry,
  ControlType,
  Example,
  Prop,
  PropValues,
} from "./types";

const quoted = /"([^"]*)"/g;

/** The control for a prop, or undefined when it can't be set by hand, such as `...props`. */
export function getControl(
  prop: Prop,
  example: Example,
): ControlType | undefined {
  if (prop.control === "none") return;
  if (prop.control) return prop.control;
  if (example.options?.[prop.name]) {
    return prop.type === "string[]" ? "many" : "select";
  }
  if (prop.type === "boolean") return "toggle";
  if (prop.type === "number") return "number";
  if (prop.type === "string" || prop.type === "ReactNode") return "text";
  if (prop.type.startsWith("(")) return "event";
  if (/^"[^"]*"(\s*\|\s*"[^"]*")*$/.test(prop.type)) return "select";
}

/** The choices of a select: the example's own, or the strings in a type such as `"md" | "lg"`. */
export function getOptions(prop: Prop, example: Example) {
  return (
    example.options?.[prop.name] ??
    Array.from(prop.type.matchAll(quoted), ([, option]) => option)
  );
}

/** The values an example starts with, including the defaults, so that they can be edited. */
export function getInitialValues(
  { props }: ComponentEntry,
  example: Example,
): PropValues {
  const defaults = props.map((prop) => [prop.name, prop.default]);
  return { ...Object.fromEntries(defaults), ...example.props };
}

/** Keeps a number inside the prop's limits. */
export function clamp({ min = -Infinity, max = Infinity }: Prop, value: number) {
  return Math.min(Math.max(value, min), max);
}

/** Writes the props that differ from their defaults as JSX attributes. */
export function getAttributes(props: Prop[], values: PropValues) {
  return props.flatMap(({ name, type, default: initial, updates }) => {
    // Without its event, a prop that is set would never change.
    if (updates && values[updates] !== undefined) {
      return [`${name}={(${updates}) => { /* Save the ${updates}. */ }}`];
    }
    const value = values[name];
    if (name === "children" || value === undefined) return [];
    if (value === (initial ?? (type === "boolean" ? false : undefined))) {
      return [];
    }
    if (value === true) return [name];
    if (typeof value === "string" && !/["\\&\n]/.test(value)) {
      return [`${name}="${value}"`];
    }
    return [`${name}={${JSON.stringify(value)}}`];
  });
}

/** An opening tag, with one attribute per line when they don't fit on one. */
export function openTag(name: string, attributes: string[]) {
  const line = `<${[name, ...attributes].join(" ")}>`;
  if (line.length <= 80) return line;
  return `<${name}\n${attributes.map((item) => `  ${item}\n`).join("")}>`;
}

/** Text between two tags, escaped when JSX would read it as code. */
export function jsxText(text: string) {
  return /[{}<>&]|^\s|\s$/.test(text) ? `{${JSON.stringify(text)}}` : text;
}
