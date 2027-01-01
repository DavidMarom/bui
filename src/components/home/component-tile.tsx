"use client";

import Link from "next/link";
import { getComponent } from "@/registry";
import { getControl, getInitialValues } from "@/registry/controls";
import type { Tile } from "./tiles";

/** Takes a slug because the examples are functions, which a server component can't pass. */
export function ComponentTile({
  slug,
  example: name,
  props,
  width,
  hue,
}: Tile) {
  const component = getComponent(slug)!;
  const example =
    component.examples.find((item) => item.name === name) ??
    component.examples[0];
  // Examples expect a handler for each event.
  const handlers = Object.fromEntries(
    component.props
      .filter((prop) => getControl(prop, example) === "event")
      .map((prop) => [prop.name, () => {}]),
  );

  return (
    <li
      style={{ backgroundColor: `oklch(0.94 0.045 ${hue})` }}
      className={`flex min-w-0 flex-col rounded-4xl p-6 sm:p-8 ${width}`}
    >
      <div className="grid min-h-56 flex-1 place-items-center pb-8">
        {example.render({
          ...getInitialValues(component, example),
          ...props,
          ...handlers,
        })}
      </div>
      <h3 className="text-xl font-semibold">
        <Link
          href={`/components/${slug}`}
          prefetch
          className="underline decoration-foreground/30 underline-offset-[6px] transition-colors hover:decoration-foreground"
        >
          {component.name}
        </Link>
      </h3>
      <p className="mt-2 max-w-prose text-foreground/80">
        {component.description}
      </p>
    </li>
  );
}
