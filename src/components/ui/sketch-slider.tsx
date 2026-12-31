"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type SketchSliderProps = Omit<
  ComponentProps<"input">,
  | "type"
  | "size"
  | "color"
  | "value"
  | "defaultValue"
  | "min"
  | "max"
  | "step"
> & {
  /** The current number. Set it to control the slider. */
  value?: number;
  /** The number at first, when the slider is not controlled. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: "md" | "lg";
  /** Any CSS color for the bead and the line behind it. */
  color?: string;
  /** How far the line can be pulled up or down, in pixels. 0 keeps it straight. */
  pull?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
};

/**
 * Give it a name with an aria-label, or with a label element and an id.
 * `className` and `style` go to the root; other props go to the range input.
 */
export function SketchSlider({
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  size = "md",
  color = "oklch(0.65 0.19 40)",
  pull = 18,
  speed = 1,
  className,
  style,
  onChange,
  ...props
}: SketchSliderProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const string = useRef<PenString>(null);

  useLayoutEffect(() => {
    const instance = createString(root.current!, id);
    string.current = instance;
    return () => instance.destroy();
  }, [id]);

  // The number or the limits may have changed with any render.
  useEffect(() => {
    string.current?.set({ pull, speed });
    string.current?.update();
  });

  return (
    <div
      ref={root}
      className={join(
        "group/string relative w-full min-w-24",
        size === "lg" ? "h-14 [--bead:34px]" : "h-11 [--bead:24px]",
        // The ink draws the lines. It is the chosen color, darkened when needed
        // so that a pale color still has 3:1 contrast on white (WCAG 1.4.11).
        "[--string-ink:var(--string)] supports-[color:oklch(from_red_l_c_h)]:[--string-ink:oklch(from_var(--string)_min(l,0.6)_min(c,0.2)_h/1)]",
        "has-disabled:[--string:var(--color-zinc-200)]! has-disabled:[--string-ink:var(--color-zinc-400)]!",
        "forced-colors:[--string:Highlight]! forced-colors:[--string-ink:Highlight]! forced-colors:has-disabled:[--string:GrayText]! forced-colors:has-disabled:[--string-ink:GrayText]!",
        className,
      )}
      style={{ "--string": color, ...style } as CSSProperties}
    >
      <input
        {...props}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          onChange?.(event);
          onValueChange?.(event.target.valueAsNumber);
        }}
        className={join(
          "peer/string absolute inset-0 m-0 size-full cursor-grab accent-(--string-ink) active:cursor-grabbing disabled:cursor-not-allowed",
          // The browser's own slider shows until the script draws the string.
          // After that it is still there, but only the drawing can be seen.
          "group-data-drawn/string:appearance-none group-data-drawn/string:opacity-0",
          "[&::-webkit-slider-thumb]:size-(--bead) [&::-webkit-slider-thumb]:appearance-none",
          "[&::-moz-range-thumb]:size-(--bead) [&::-moz-range-thumb]:border-0",
        )}
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden size-full overflow-visible group-data-drawn/string:block peer-focus-visible/string:[--ring:1]"
      >
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-zinc-500 group-has-disabled/string:stroke-zinc-300 forced-colors:stroke-[CanvasText]"
        >
          <path strokeWidth="1.8" />
          <circle r="2.6" className="fill-white forced-colors:fill-[Canvas]" strokeWidth="1.6" />
          <circle r="2.6" className="fill-white forced-colors:fill-[Canvas]" strokeWidth="1.6" />
        </g>
        <path
          fill="none"
          stroke="var(--string-ink)"
          strokeWidth={size === "lg" ? 5.5 : 4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g>
          <circle
            r="1.42"
            fill="none"
            stroke="var(--string-ink)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            opacity="var(--ring, 0)"
          />
          <circle r="0.98" className="fill-white forced-colors:fill-[Canvas]" />
          <circle
            r="0.76"
            fill="var(--string)"
            stroke="var(--string-ink)"
            strokeWidth="1.4"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={sketchCircle(id)}
            fill="none"
            stroke="var(--string-ink)"
            strokeWidth="1.8"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>
    </div>
  );
}

function toHash(seed: string) {
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
  return hash;
}

/**
 * A circle drawn with one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The seed gives each slider its own drawing.
 */
function sketchCircle(seed: string) {
  const hash = toHash(seed);
  const points = Array.from({ length: 58 }, (_, index) => {
    const turn = (index / 57) * 6.85;
    const angle = (hash % 6.28) + turn;
    const r =
      1 +
      0.03 * Math.sin(2 * angle + hash) +
      0.02 * Math.sin(3 * angle + hash * 2) +
      0.026 * (turn - 3.4);
    return `${(r * Math.cos(angle)).toFixed(3)} ${(r * Math.sin(angle)).toFixed(3)}`;
  });
  return `M${points.join("L")}`;
}

type PenString = ReturnType<typeof createString>;
type Point = { x: number; y: number };

const STEP = 1 / 960;
/** The string is a row of points that pull on their neighbors. The ends are tied. */
const POINTS = 41;

/** A smooth line through the middles of the points. */
function curve(points: Point[]) {
  const write = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  let path = `M${write(points[0])}`;
  for (let index = 1; index < points.length - 1; index++) {
    const { x, y } = points[index];
    const next = points[index + 1];
    path += `Q${write(points[index])} ${write({ x: (x + next.x) / 2, y: (y + next.y) / 2 })}`;
  }
  return `${path}L${write(points[points.length - 1])}`;
}

/**
 * Draws the slider as a bead on a tight string. While someone holds the bead,
 * the string bends to follow the pointer up and down. When they let go it
 * snaps back and rings, like a guitar string. A cursor that crosses the string
 * strums it, and the arrow keys pluck it.
 */
function createString(root: HTMLElement, seed: string) {
  const input = root.querySelector("input")!;
  const svg = input.nextElementSibling!;
  const [back, front, bead] = svg.children;
  const [line, start, end] = back.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const hash = toHash(seed);

  /** How far each point is from its place, and how fast it moves. */
  const offset = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  /** Where the bead is on the string, from 0 to 1. */
  const at = { value: 0, velocity: 0 };

  let options = { pull: 0, speed: 1 };
  let width = 0;
  let height = 0;
  let radius = 0;
  let goal = 0;
  /** How far the pointer pulls the string, while someone holds the bead. */
  let held: number | null = null;
  let cursor: (Point & { time: number }) | null = null;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function measure() {
    width = root.clientWidth;
    height = root.clientHeight;
    const style = getComputedStyle(root);
    radius = parseFloat(style.getPropertyValue("--bead")) / 2;
    const min = Number(input.min);
    const range = Number(input.max) - min;
    const part = range > 0 ? (input.valueAsNumber - min) / range : 0;
    // The browser keeps its own thumb inside the ends, so the bead does too.
    const place = (radius + part * (width - 2 * radius)) / (width || 1);
    goal = style.direction === "rtl" ? 1 - place : place;
  }

  function settle() {
    moving = false;
    last = pending = 0;
    offset.fill(0);
    velocity.fill(0);
    measure();
    at.value = goal;
    at.velocity = 0;
    draw();
  }

  /** Hits the string around this place, from 0 to 1. */
  function pluck(place: number, strength: number) {
    for (let index = 1; index < POINTS - 1; index++) {
      const away = (index / (POINTS - 1) - place) / 0.09;
      velocity[index] += strength * Math.exp(-away * away);
    }
  }

  function simulate(dt: number) {
    at.velocity += (75 * 75 * (goal - at.value) - 2 * 0.62 * 75 * at.velocity) * dt;
    at.value += at.velocity * dt;
    const bead = Math.min(0.99, Math.max(0.01, at.value));
    for (let index = 1; index < POINTS - 1; index++) {
      if (held !== null) {
        // Two straight pieces that meet at the bead.
        const place = index / (POINTS - 1);
        const share = place < bead ? place / bead : (1 - place) / (1 - bead);
        force[index] = 4900 * (held * share - offset[index]) - 80 * velocity[index];
      } else {
        const before = index - 1;
        const after = index + 1;
        force[index] =
          300000 * (offset[before] + offset[after] - 2 * offset[index]) +
          60 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
          7 * velocity[index];
      }
    }
    for (let index = 1; index < POINTS - 1; index++) {
      velocity[index] += force[index] * dt;
      offset[index] += velocity[index] * dt;
    }
  }

  /** The string at this place, with the small bumps of a pen line. */
  function locate(place: number): Point {
    const x = 4 + place * (width - 8);
    const exact = Math.min(Math.max(place, 0), 1) * (POINTS - 1);
    const index = Math.min(Math.floor(exact), POINTS - 2);
    const part = exact - index;
    const limit = Math.max(options.pull, 0) * 1.2;
    const bend = offset[index] * (1 - part) + offset[index + 1] * part;
    const pen = 0.9 * Math.sin(x / 31 + hash) + 0.5 * Math.sin(x / 13 + hash * 2);
    return {
      x,
      y: height / 2 + pen + (limit ? limit * Math.tanh(bend / limit) : 0),
    };
  }

  function draw() {
    if (!width) return;
    const rtl = getComputedStyle(root).direction === "rtl";
    const count = Math.max(POINTS, Math.round(width / 6));
    const whole = Array.from({ length: count }, (_, index) =>
      locate(index / (count - 1)),
    );
    line.setAttribute("d", curve(whole));
    [start, end].forEach((knot, index) => {
      const { x, y } = whole[index ? count - 1 : 0];
      knot.setAttribute("cx", `${x}`);
      knot.setAttribute("cy", `${y}`);
    });

    const edge = radius / width;
    const x = Math.min(1 - edge, Math.max(edge, at.value)) * width;
    const place = (x - 4) / (width - 8);
    const { y } = locate(place);
    const done = whole.filter((point) => (rtl ? point.x > x : point.x < x));
    front.setAttribute(
      "d",
      done.length > 1
        ? curve(rtl ? [{ x, y }, ...done] : [...done, { x, y }])
        : "",
    );
    const before = locate(place - 0.03);
    const after = locate(place + 0.03);
    const tilt = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI;
    // A fast bead gets longer and thinner.
    const long = 1 + 0.22 * Math.tanh(Math.abs(at.velocity) / 6);
    bead.setAttribute(
      "transform",
      `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${tilt.toFixed(1)}) scale(${(radius * long).toFixed(2)} ${(radius / long).toFixed(2)})`,
    );
  }

  function tick(now: number) {
    frame = 0;
    const before = goal;
    measure();
    if (reducedMotion.matches || !width) return settle();
    if (Math.abs(goal - before) > 1e-6) {
      // The keys have no pull of their own, so they pluck the string instead.
      if (held === null) pluck(goal, -190 * Math.tanh(options.pull / 12));
      moving = true;
    }
    if (!moving) return settle();
    pending +=
      (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      held === null &&
      Math.abs(goal - at.value) * width < 0.05 &&
      Math.abs(at.velocity) * width < 2 &&
      offset.every((value) => Math.abs(value) < 0.06) &&
      velocity.every((value) => Math.abs(value) < 3)
    ) {
      return settle();
    }
    draw();
    update();
  }

  function update() {
    frame ||= requestAnimationFrame(tick);
  }

  function wake() {
    if (reducedMotion.matches) return;
    moving = true;
    update();
  }

  function grab(event: PointerEvent) {
    if (input.disabled || event.button) return;
    follow(event);
    held ??= 0;
    wake();
  }

  function follow(event: PointerEvent) {
    const box = root.getBoundingClientRect();
    const from = cursor;
    const to = {
      x: (event.clientX - box.left) / (box.width || 1),
      y: event.clientY - box.top - box.height / 2,
      time: event.timeStamp,
    };
    cursor = to;
    const { pull } = options;
    if (event.type === "pointerdown" || held !== null) {
      // The further it is pulled, the harder it gets.
      held = pull > 0 ? pull * Math.tanh(to.y / 1.6 / pull) : 0;
      return wake();
    }
    if (!from || pull <= 0 || input.disabled || event.pointerType === "touch") {
      return;
    }
    // Strum: the cursor went from one side of the string to the other.
    if (from.y < 0 === to.y < 0) return;
    const place = (from.x + to.x) / 2;
    if (place < 0 || place > 1) return;
    const seconds = Math.max(to.time - from.time, 4) / 1000;
    pluck(place, 420 * Math.tanh((to.y - from.y) / seconds / 700) * Math.tanh(pull / 12));
    wake();
  }

  function release() {
    if (held === null) return;
    held = null;
    wake();
  }

  function refresh() {
    if (!moving) settle();
  }

  const resize = new ResizeObserver(refresh);
  resize.observe(root);
  input.addEventListener("pointerdown", grab);
  window.addEventListener("pointermove", follow, { passive: true });
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  input.addEventListener("input", update);
  window.addEventListener("resize", refresh);
  // A form reset changes the number without an event on the input.
  document.addEventListener("reset", update);
  settle();
  root.dataset.drawn = "";

  return {
    /** Follows the input on the next frame. */
    update,
    set({ pull, speed }: typeof options) {
      options = { pull, speed: Math.max(speed, 0.05) };
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      input.removeEventListener("pointerdown", grab);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      input.removeEventListener("input", update);
      window.removeEventListener("resize", refresh);
      document.removeEventListener("reset", update);
      delete root.dataset.drawn;
    },
  };
}
