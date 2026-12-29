"use client";

import { Fragment, useEffect, useState } from "react";
import { getComponent } from "@/registry";
import {
  clamp,
  getAttributes,
  getControl,
  getInitialValues,
} from "@/registry/controls";
import type {
  ComponentEntry,
  Example,
  PropValue,
  PropValues,
} from "@/registry/types";
import { CodeBlock } from "./code-block";
import { Controls } from "./controls";

const widths = { Full: "100%", Tablet: "768px", Phone: "375px" };

/** Takes a slug because the examples are functions, which a server component can't pass. */
export function Playground({ slug }: { slug: string }) {
  const component = getComponent(slug)!;
  const [example, setExample] = useState(component.examples[0]);
  const [values, setValues] = useState<PropValues>(
    getInitialValues(component, example),
  );
  /** The last value each event was called with. */
  const [events, setEvents] = useState<Record<string, string>>({});
  const [run, setRun] = useState(0);
  const [width, setWidth] = useState<keyof typeof widths>("Full");

  function start(next: Example) {
    setExample(next);
    setValues(getInitialValues(component, next));
    setEvents({});
    setRun(run + 1);
  }

  const current = { ...values };
  const handlers: Record<string, (value: PropValue) => void> = {};
  for (const prop of component.props) {
    const value = current[prop.name];
    if (typeof value === "number") current[prop.name] = clamp(prop, value);
    if (getControl(prop, example) !== "event") continue;
    handlers[prop.name] = (value) => {
      setEvents((events) => ({ ...events, [prop.name]: JSON.stringify(value) }));
      const target = prop.updates;
      if (!target) return;
      setValues((values) =>
        values[target] === undefined
          ? values
          : { ...values, [target]: value },
      );
    };
  }

  const previewKey = JSON.stringify([
    run,
    ...component.props.map(({ name, restartOn }) => restartOn?.(values[name])),
  ]);

  return (
    <>
      <section
        aria-label="Preview"
        className="overflow-hidden rounded-2xl border border-line"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line p-2">
          <Choice
            label="Example"
            options={component.examples.map(({ name }) => name)}
            value={example.name}
            onChange={(name) =>
              start(component.examples.find((item) => item.name === name)!)
            }
          />
          <div className="sm:ml-auto">
            <Choice
              label="Width"
              options={Object.keys(widths) as (keyof typeof widths)[]}
              value={width}
              onChange={setWidth}
            />
          </div>
        </div>
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="grid overflow-x-auto bg-surface">
            <div
              data-preview
              style={{ width: widths[width] }}
              className="mx-auto grid min-h-96 place-items-center bg-background p-6 text-foreground sm:p-10"
            >
              <Fragment key={previewKey}>
                {example.render({ ...current, ...handlers })}
              </Fragment>
            </div>
          </div>
          <Controls
            component={component}
            example={example}
            values={values}
            events={events}
            onChange={(name, value) =>
              setValues((values) => ({ ...values, [name]: value }))
            }
            onReset={() => start(example)}
          />
        </div>
        <TypedClasses component={component} example={example} values={values} />
      </section>

      <section aria-labelledby="usage" className="flex flex-col gap-4">
        <h2 id="usage" className="text-xl font-semibold">
          Usage
        </h2>
        <p className="max-w-prose text-muted">
          This code matches the preview, with the properties you set.
        </p>
        <CodeBlock
          label="Example"
          code={example.code(getAttributes(component.props, current), current)}
        />
      </section>
    </>
  );
}

/** Adds the CSS for classes typed in the controls. The site's own CSS doesn't have them. */
function TypedClasses({
  component,
  example,
  values,
}: {
  component: ComponentEntry;
  example: Example;
  values: PropValues;
}) {
  const [css, setCss] = useState("");
  const classes = component.props
    .filter(
      (prop) =>
        getControl(prop, example) === "classes" &&
        values[prop.name] !== example.props?.[prop.name],
    )
    .map((prop) => values[prop.name] ?? "")
    .join(" ")
    .trim();

  useEffect(() => {
    if (!classes) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/components/${component.slug}/classes?${new URLSearchParams({ add: classes })}`,
          { signal: controller.signal },
        );
        if (response.ok) setCss(await response.text());
      } catch {
        // Aborted by the next key, or offline: the preview keeps the CSS it has.
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [classes, component.slug]);

  // Components that measure themselves need to look again when the CSS arrives.
  useEffect(() => {
    window.dispatchEvent(new Event("resize"));
  }, [css]);

  return classes && css ? <style>{css}</style> : null;
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="h-9 rounded-full px-3.5 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground aria-pressed:bg-accent aria-pressed:text-on-accent"
        >
          {option}
        </button>
      ))}
    </div>
  );
}
