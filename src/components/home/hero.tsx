"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import logo from "@/app/bubble-ui-logo.png";
import { useCopy } from "@/components/catalog/copy-button";
import { BubbleButton } from "@/components/ui/bubble-button";
import {
  JellyRadio,
  JellyRadioGroup,
} from "@/components/ui/jelly-radio-group";
import { JellySwitch } from "@/components/ui/jelly-switch";
import { SketchSlider } from "@/components/ui/sketch-slider";

const flavors = {
  blueberry: { label: "Blueberry", color: "oklch(0.62 0.16 255)" },
  strawberry: { label: "Strawberry", color: "oklch(0.62 0.2 10)" },
  mango: { label: "Mango", color: "oklch(0.72 0.16 60)" },
  lime: { label: "Lime", color: "oklch(0.68 0.18 135)" },
  grape: { label: "Grape", color: "oklch(0.6 0.18 300)" },
};

type Flavor = keyof typeof flavors;

const copyLabels = {
  idle: "Copy agent prompt",
  copied: "Copied",
  failed: "Copy failed",
};

/** The controls on the right set the props of every component in the hero. */
export function Hero({ prompt }: { prompt: string }) {
  const [flavor, setFlavor] = useState<Flavor>("blueberry");
  const [speed, setSpeed] = useState(1);
  const [shine, setShine] = useState(true);
  const { status, copy } = useCopy(prompt);
  const { color } = flavors[flavor];
  const look = { color, speed, shine };

  return (
    <section
      aria-labelledby="hero-title"
      style={{ "--flavor": color } as CSSProperties}
      className="grid lg:min-h-[min(44rem,calc(100dvh-4rem))] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
    >
      <div className="flex flex-col justify-center px-5 pt-8 pb-14 sm:px-10 lg:py-10 xl:py-16 lg:pl-[max(2.5rem,calc((100vw-80rem)/2))]">
        <Image
          src={logo}
          alt="Bubble UI"
          preload
          sizes="(min-width: 80rem) 20rem, 16rem"
          className="-ml-3 h-auto w-64 xl:w-80"
        />
        <h1
          id="hero-title"
          className="mt-6 max-w-[14ch] xl:mt-8 text-[clamp(2.5rem,1.6rem+3.4vw,4.25rem)] leading-[1.08] font-bold tracking-[-0.02em] text-balance"
        >
          React components that wobble, splash and pop
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg text-muted">
          Bubble UI is a catalog of React and Tailwind components with playful,
          physical motion. Try one here, then take its code: a single file that
          is yours to change.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-x-4 gap-y-3">
          <a
            href="#components"
            className="inline-flex min-h-14 items-center rounded-full bg-accent px-8 text-lg font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            Browse components
          </a>
          <BubbleButton {...look} size="lg" onClick={copy}>
            {/* Every label takes up space, so that the bubble keeps its size. */}
            <span aria-live="polite" className="grid">
              {Object.entries(copyLabels).map(([key, label]) => (
                <span
                  key={key}
                  className={`col-start-1 row-start-1 ${key === status ? "" : "invisible"}`}
                >
                  {label}
                </span>
              ))}
            </span>
          </BubbleButton>
        </div>
      </div>

      <div className="flex items-center justify-center bg-[color-mix(in_oklab,var(--flavor)_22%,white)] px-5 py-12 transition-colors duration-500 sm:px-10 lg:rounded-bl-[5rem]">
        <div
          role="group"
          aria-label="Try the components"
          className="w-full max-w-md rounded-4xl bg-background p-6 sm:p-9"
        >
          <p id="flavor" className="font-semibold">
            Flavor
          </p>
          <div className="mt-2 flex items-center justify-between gap-4">
            <JellyRadioGroup
              {...look}
              aria-labelledby="flavor"
              value={flavor}
              onValueChange={(value) => setFlavor(value as Flavor)}
            >
              {Object.entries(flavors).map(([value, { label }]) => (
                <JellyRadio key={value} value={value}>
                  {label}
                </JellyRadio>
              ))}
            </JellyRadioGroup>
            <BubbleButton
              {...look}
              size="lg"
              className="size-24 shrink-0 px-0! min-[22rem]:size-32 sm:size-44 sm:text-2xl"
            >
              Pop me
            </BubbleButton>
          </div>

          <div className="mt-6 flex items-baseline justify-between">
            <label htmlFor="speed" className="font-semibold">
              Speed
            </label>
            <span aria-hidden="true" className="text-muted tabular-nums">
              {speed.toFixed(1)}×
            </span>
          </div>
          <SketchSlider
            id="speed"
            color={color}
            speed={speed}
            min={0.2}
            max={2}
            step={0.1}
            value={speed}
            onValueChange={setSpeed}
            aria-valuetext={`${speed.toFixed(1)} times`}
          />

          <JellySwitch
            {...look}
            checked={shine}
            onCheckedChange={setShine}
            className="mt-4"
          >
            Shine
          </JellySwitch>
        </div>
      </div>
    </section>
  );
}
