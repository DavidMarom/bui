"use client";

import { Fragment, useState } from "react";
import type { Example } from "@/registry/types";

const widths = { Full: "100%", Tablet: "768px", Phone: "375px" };

export function Stage({ examples }: { examples: Example[] }) {
  const names = examples.map((example) => example.name);
  const [active, setActive] = useState(names[0]);
  const [width, setWidth] = useState<keyof typeof widths>("Full");

  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line p-2">
        <Choice
          label="Example"
          options={names}
          value={active}
          onChange={setActive}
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
      <div className="overflow-x-auto bg-surface">
        <div
          style={{ width: widths[width] }}
          className="mx-auto grid min-h-96 place-items-center bg-background p-6 text-foreground sm:p-10"
        >
          {/* The key gives each example its own state. */}
          <Fragment key={active}>
            {examples.find((example) => example.name === active)?.render}
          </Fragment>
        </div>
      </div>
    </div>
  );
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
