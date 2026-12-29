"use client";

import { useId } from "react";
import { clamp, getControl, getOptions } from "@/registry/controls";
import type {
  ComponentEntry,
  ControlType,
  Example,
  Prop,
  PropValue,
  PropValues,
} from "@/registry/types";

type OnChange = (value: PropValue | undefined) => void;

const field =
  "w-full min-w-0 rounded-lg border border-muted/60 bg-background px-3 text-sm transition-colors placeholder:text-muted hover:border-muted";

/** One control for each prop that can be set by hand. */
export function Controls({
  component,
  example,
  values,
  events,
  onChange,
  onReset,
}: {
  component: ComponentEntry;
  example: Example;
  values: PropValues;
  events: Record<string, string>;
  onChange: (name: string, value: PropValue | undefined) => void;
  onReset: () => void;
}) {
  return (
    <div className="border-t border-line bg-surface p-5 xl:border-t-0 xl:border-l">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Properties</h2>
        <button
          type="button"
          onClick={onReset}
          className="-mr-3 h-9 rounded-full px-3 text-sm font-medium text-accent-text transition-colors hover:bg-line"
        >
          Reset
        </button>
      </div>
      <div className="flex flex-col gap-1">
        {component.props.map((prop) => {
          const control = getControl(prop, example);
          return (
            control && (
              <Row
                key={prop.name}
                prop={prop}
                control={control}
                options={getOptions(prop, example)}
                value={values[prop.name]}
                event={events[prop.name]}
                onChange={(value) => onChange(prop.name, value)}
              />
            )
          );
        })}
      </div>
    </div>
  );
}

type RowProps = {
  prop: Prop;
  control: ControlType;
  options: string[];
  value: PropValue | undefined;
  event: string | undefined;
  onChange: OnChange;
};

function Row(props: RowProps) {
  const id = useId();
  const { name } = props.prop;
  const labelClass = "truncate font-mono text-sm";
  return (
    <div className="grid min-h-11 grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3">
      {props.control === "event" ? (
        <>
          <span className={labelClass}>{name}</span>
          <span className="truncate text-sm text-muted">
            {props.event === undefined ? (
              "Not called yet"
            ) : (
              <>
                Called with <code className="font-mono">{props.event}</code>
              </>
            )}
          </span>
        </>
      ) : props.control === "many" ? (
        <>
          <span id={id} className={labelClass}>
            {name}
          </span>
          <Many {...props} labelledBy={id} />
        </>
      ) : (
        <>
          <label htmlFor={id} className={labelClass}>
            {name}
          </label>
          <Input {...props} id={id} />
        </>
      )}
    </div>
  );
}

/** Buttons for a list of values. An empty list is not the same as a prop that is not set. */
function Many({
  labelledBy,
  options,
  value,
  onChange,
}: RowProps & { labelledBy: string }) {
  const chosen = Array.isArray(value) ? value : undefined;
  const choices = [
    { label: "Not set", pressed: !chosen, next: chosen ? undefined : [] },
    ...options.map((option) => ({
      label: option,
      pressed: Boolean(chosen?.includes(option)),
      next: options.filter(
        (item) => (item === option) !== Boolean(chosen?.includes(item)),
      ),
    })),
  ];
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className="flex flex-wrap gap-1 py-1.5"
    >
      {choices.map(({ label, pressed, next }) => (
        <button
          key={label}
          type="button"
          aria-pressed={pressed}
          onClick={() => onChange(next)}
          className="h-7 rounded-lg border border-muted/60 bg-background px-2 text-sm transition-colors hover:border-muted aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Input({
  id,
  prop,
  control,
  options,
  value,
  onChange,
}: RowProps & { id: string }) {
  const placeholder = prop.default === undefined ? "Not set" : `${prop.default}`;

  if (control === "toggle") {
    return (
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={Boolean(value ?? prop.default)}
        onChange={(event) => onChange(event.target.checked)}
        className="relative h-6 w-11 cursor-pointer appearance-none rounded-full bg-muted/70 transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-background before:transition-transform checked:bg-accent checked:before:translate-x-5 hover:bg-muted checked:hover:bg-accent-hover motion-reduce:before:transition-none"
      />
    );
  }

  if (control === "select") {
    const selected = value ?? prop.default;
    return (
      // Indexes, because an option can be an empty string.
      <select
        id={id}
        value={options.findIndex((option) => option === selected)}
        onChange={(event) => onChange(options[Number(event.target.value)])}
        className={`${field} h-9 cursor-pointer px-2`}
      >
        {prop.default === undefined && <option value={-1}>Not set</option>}
        {options.map((option, index) => (
          <option key={option} value={index}>
            {option || "No selection"}
          </option>
        ))}
      </select>
    );
  }

  if (control === "number") {
    const { min, max, step = "any" } = prop;
    return (
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value === undefined ? "" : Number(value)}
        placeholder={placeholder}
        onChange={({ target }) =>
          onChange(target.value === "" ? undefined : target.valueAsNumber)
        }
        // Not while typing: the 0 of 0.5 can be under the minimum.
        onBlur={() =>
          typeof value === "number" && onChange(clamp(prop, value))
        }
        className={`${field} h-9 tabular-nums`}
      />
    );
  }

  if (control === "classes") {
    return (
      <textarea
        id={id}
        rows={1}
        value={String(value ?? "")}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(event) =>
          onChange(event.target.value.replace(/\n/g, " ") || undefined)
        }
        className={`${field} my-1 field-sizing-content min-h-9 resize-none py-1.75`}
      />
    );
  }

  const text = (
    <input
      id={id}
      type="text"
      value={value === undefined ? "" : String(value)}
      placeholder={placeholder}
      spellCheck={prop.type === "ReactNode"}
      autoComplete="off"
      onChange={(event) => onChange(event.target.value || undefined)}
      className={`${field} h-9`}
    />
  );
  if (control !== "color") return text;

  const color = String(value ?? prop.default ?? "");
  return (
    <div className="flex items-center gap-2">
      <span
        style={{ backgroundColor: color }}
        className="relative size-9 shrink-0 rounded-lg border border-muted/60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
      >
        <input
          type="color"
          aria-label={`Pick ${prop.name}`}
          // The picker only reads hex, so convert the color just before it opens.
          onClick={(event) => (event.currentTarget.value = toHex(color))}
          onChange={(event) => onChange(event.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </span>
      {text}
    </div>
  );
}

/** Converts any CSS color to #rrggbb. */
function toHex(color: string) {
  const context = document.createElement("canvas").getContext("2d")!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}
