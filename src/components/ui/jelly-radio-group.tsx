"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";

type Size = "md" | "lg";

type GroupContext = {
  name: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  required?: boolean;
  size: Size;
  onValueChange?: (value: string) => void;
};

const Context = createContext<GroupContext | null>(null);

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Screen readers announce the group by its name, so it must have one. */
type GroupName =
  | { "aria-label": string; "aria-labelledby"?: string }
  | { "aria-label"?: string; "aria-labelledby": string };

export type JellyRadioGroupProps = Omit<
  ComponentProps<"div">,
  "defaultValue" | "color" | "aria-label" | "aria-labelledby"
> &
  GroupName & {
  /** The selected value. Set it to control the group; use "" for no selection. */
  value?: string;
  /** The value selected at first, when the group is not controlled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The field name in a form. */
  name?: string;
  orientation?: "vertical" | "horizontal";
  size?: Size;
  /** Any CSS color for the jelly. */
  color?: string;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots on the jelly. */
  shine?: boolean;
  disabled?: boolean;
  required?: boolean;
};

export function JellyRadioGroup({
  value,
  defaultValue,
  onValueChange,
  name,
  orientation = "vertical",
  size = "md",
  color = "oklch(0.6 0.118 185)",
  speed = 1,
  shine = true,
  disabled,
  required,
  className,
  style,
  children,
  onChange,
  onPointerDown,
  ...props
}: JellyRadioGroupProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const jelly = useRef<Jelly>(null);

  useLayoutEffect(() => {
    const instance = createJelly(root.current!);
    jelly.current = instance;
    return () => instance.destroy();
  }, []);

  // The selection or the layout may have changed with any render.
  useEffect(() => {
    jelly.current?.setSpeed(speed);
    jelly.current?.update();
  });

  return (
    <Context
      value={{
        name: name ?? id,
        value,
        defaultValue,
        disabled,
        required,
        size,
        onValueChange,
      }}
    >
      <div
        ref={root}
        role="radiogroup"
        aria-required={required}
        aria-disabled={disabled}
        className={join(
          "group/jelly relative flex text-zinc-900",
          // The ink draws the lines. It is the jelly color, darkened when needed
          // so that a pale jelly still has 3:1 contrast on white (WCAG 1.4.11).
          "[--jelly-ink:var(--jelly)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-ink:oklch(from_var(--jelly)_min(l,0.6)_min(c,0.2)_h/1)]",
          "forced-colors:[--jelly:Highlight]! forced-colors:[--jelly-ink:Highlight]!",
          orientation === "vertical"
            ? "flex-col items-start gap-1"
            : "flex-row flex-wrap gap-x-7 gap-y-1",
          className,
        )}
        style={{ "--jelly": color, ...style } as CSSProperties}
        onChange={(event) => {
          onChange?.(event);
          jelly.current?.update();
        }}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          jelly.current?.poke(event.target as Element);
        }}
        {...props}
      >
        {children}
        <svg
          aria-hidden="true"
          width="1"
          height="1"
          className="pointer-events-none absolute top-0 left-0 overflow-visible group-has-[:checked:disabled]/jelly:opacity-40"
        >
          <g visibility="hidden">
            <path
              fill="var(--jelly)"
              stroke="var(--jelly-ink)"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            <g fill="white" className={shine ? undefined : "hidden"}>
              <ellipse
                cx="-0.34"
                cy="-0.42"
                rx="0.27"
                ry="0.16"
                transform="rotate(-38 -0.34 -0.42)"
                opacity="0.75"
              />
              <circle cx="0.36" cy="0.3" r="0.13" opacity="0.4" />
              <circle cx="0.08" cy="0.52" r="0.08" opacity="0.4" />
            </g>
          </g>
          <g fill="var(--jelly)">
            {Array.from({ length: DROPS }, (_, index) => (
              <ellipse key={index} />
            ))}
          </g>
        </svg>
      </div>
    </Context>
  );
}

export type JellyRadioProps = Omit<
  ComponentProps<"input">,
  "type" | "name" | "size" | "checked" | "defaultChecked" | "value"
> & { value: string };

/** One option. `className` styles the label; other props go to the radio input. */
export function JellyRadio({
  value,
  disabled,
  className,
  children,
  onChange,
  ...props
}: JellyRadioProps) {
  const group = useContext(Context);
  if (!group) throw new Error("JellyRadio must be inside a JellyRadioGroup.");

  const checked =
    group.value === undefined
      ? { defaultChecked: group.defaultValue === value }
      : { checked: group.value === value };

  return (
    <label
      className={join(
        "flex min-h-11 cursor-pointer items-center has-disabled:cursor-not-allowed has-disabled:text-zinc-500",
        group.size === "lg" ? "gap-4 text-lg" : "gap-3 text-base",
        className,
      )}
    >
      <span className="grid shrink-0">
        <input
          {...props}
          {...checked}
          type="radio"
          name={group.name}
          value={value}
          disabled={group.disabled || disabled}
          required={group.required}
          onChange={(event) => {
            onChange?.(event);
            group.onValueChange?.(value);
          }}
          className={join(
            "peer/radio col-start-1 row-start-1 m-0 cursor-[inherit] appearance-none rounded-full",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--jelly-ink)",
            group.size === "lg" ? "size-11" : "size-7",
          )}
        />
        <svg
          aria-hidden="true"
          viewBox="-14 -14 28 28"
          className={join(
            "pointer-events-none col-start-1 row-start-1 overflow-visible stroke-zinc-500 transition-[stroke] duration-100",
            "peer-[:enabled:hover:not(:checked)]/radio:stroke-zinc-800 peer-disabled/radio:stroke-zinc-300 peer-checked/radio:stroke-(--jelly-ink)",
            "forced-colors:stroke-[CanvasText] forced-colors:peer-checked/radio:stroke-[Highlight] forced-colors:peer-disabled/radio:stroke-[GrayText]",
            // A plain dot until the script draws the jelly.
            "group-not-data-jelly/jelly:peer-checked/radio:[--dot:1]",
            group.size === "lg" ? "size-11 stroke-[1.3]" : "size-7 stroke-[1.6]",
          )}
        >
          <g>
            <path d={sketchCircle(value)} className="fill-white forced-colors:fill-[Canvas]" strokeLinecap="round" />
          </g>
          <circle
            r="10"
            fill="var(--jelly)"
            stroke="var(--jelly-ink)"
            opacity="var(--dot, 0)"
          />
        </svg>
      </span>
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </label>
  );
}

/**
 * A circle drawn with one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The seed gives each option its own drawing.
 */
function sketchCircle(seed: string) {
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
  const start = hash % 6.28;
  const points = Array.from({ length: 58 }, (_, index) => {
    const turn = (index / 57) * 6.85;
    const angle = start + turn;
    const r =
      12.9 +
      0.45 * Math.sin(2 * angle + hash) +
      0.25 * Math.sin(3 * angle + hash * 2) +
      0.32 * (turn - 3.4);
    return `${(r * Math.cos(angle)).toFixed(2)} ${(r * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join("L")}`;
}

type Jelly = ReturnType<typeof createJelly>;

/** A damped spring. `frequency` is in radians per second; damping below 1 wobbles. */
function spring(frequency: number, damping: number) {
  return {
    value: 0,
    velocity: 0,
    target: 0,
    step(dt: number) {
      this.velocity +=
        (frequency * frequency * (this.target - this.value) -
          2 * damping * frequency * this.velocity) *
        dt;
      this.value += this.velocity * dt;
    },
    snap(value: number) {
      this.value = this.target = value;
      this.velocity = 0;
    },
    resting(tolerance: number) {
      return (
        Math.abs(this.target - this.value) < tolerance &&
        Math.abs(this.velocity) < tolerance * frequency
      );
    },
  };
}

const STEP = 1 / 480;
const POINTS = 40;
const DROPS = 9;

/** A matrix that stretches one way and squeezes the other, so the area holds. */
function stretchMatrix(a: number, b: number, size: number, x: number, y: number) {
  const amount = Math.hypot(a, b);
  const grow = Math.cosh(amount);
  const skew = amount ? Math.sinh(amount) / amount : 0;
  return `matrix(${[
    size * (grow + a * skew),
    size * b * skew,
    size * b * skew,
    size * (grow - a * skew),
    x,
    y,
  ].join(" ")})`;
}

/**
 * Draws the selected dot as a blob of jelly. The blob speeds up all the way to
 * the new option and hits it at full speed. Speed pulls the blob out of shape,
 * the impact flattens it and throws drops, and soft springs wobble it back.
 */
function createJelly(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>(":scope > svg")!;
  const [blob, splashes] = svg.children;
  const [skin, bubbles] = blob.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const x = { value: 0, velocity: 0, target: 0 };
  const y = { value: 0, velocity: 0, target: 0 };
  const scale = spring(48, 0.5);
  // Each pair is a direction: stretch along it, a tapered tail, and ripples.
  const stretch = [spring(46, 0.15), spring(46, 0.15)];
  const tail = [spring(60, 0.12), spring(60, 0.12)];
  const ripple = [spring(72, 0.1), spring(72, 0.1)];
  const slosh = [spring(38, 0.2), spring(38, 0.2)];
  const shape = [...stretch, ...tail, ...ripple, ...slosh];

  const drops = Array.from(splashes.children, (node) => ({
    node,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 0,
    age: 1,
    life: 1,
  }));

  let rings: ReturnType<typeof findRings> = [];
  let selected: HTMLInputElement | null = null;
  let radius = 0;
  let speed = 1;
  /** Seconds until the blob lands. */
  let flight = 0;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  /** The outlines, which the blob drags along and shoves aside as it passes. */
  function findRings() {
    return Array.from(
      root.querySelectorAll<HTMLInputElement>("input[type=radio]"),
      (input) => ({
        outline: input.nextElementSibling!.firstElementChild!,
        width: input.offsetWidth,
        x: input.offsetLeft + input.offsetWidth / 2,
        y: input.offsetTop + input.offsetHeight / 2,
        shift: [spring(30, 0.25), spring(30, 0.25)],
        /** How hard the blob shoves it aside: to one side below 0, to the other above. */
        aside: 0,
      }),
    );
  }

  function measure() {
    if (!selected) return;
    radius = selected.offsetWidth * 0.34;
    x.target = selected.offsetLeft + selected.offsetWidth / 2;
    y.target = selected.offsetTop + selected.offsetHeight / 2;
  }

  function findSelected() {
    return root.querySelector<HTMLInputElement>("input[type=radio]:checked");
  }

  function arrive() {
    flight = 0;
    for (const axis of [x, y]) {
      axis.value = axis.target;
      axis.velocity = 0;
    }
  }

  function settle() {
    moving = false;
    last = 0;
    measure();
    arrive();
    scale.snap(selected ? 1 : 0);
    shape.forEach((part) => part.snap(0));
    rings.forEach((ring) => ring.shift.forEach((part) => part.snap(0)));
    drops.forEach((drop) => (drop.age = drop.life));
    draw();
  }

  /** Throws drops, mostly to the sides of the direction of impact. */
  function splash(angle: number, force: number) {
    drops.forEach((drop, index) => {
      const side = index % 2 ? 1 : -1;
      const direction = angle + side * (0.5 + 2 * Math.random());
      const push = radius * (11 + 15 * Math.random()) * force;
      drop.vx = Math.cos(direction) * push;
      drop.vy = Math.sin(direction) * push;
      drop.x = x.target + Math.cos(direction) * radius * 0.8;
      drop.y = y.target + Math.sin(direction) * radius * 0.8;
      drop.size = radius * (0.13 + 0.17 * Math.random());
      drop.life = 0.2 + 0.16 * Math.random();
      drop.age = 0;
    });
  }

  function land() {
    const angle = Math.atan2(y.velocity, x.velocity);
    const force = Math.tanh(Math.hypot(x.velocity, y.velocity) / radius / 50);
    const kick = (pair: typeof stretch, amount: number, lobes: number) => {
      pair[0].velocity += amount * force * Math.cos(lobes * angle);
      pair[1].velocity += amount * force * Math.sin(lobes * angle);
    };
    kick(stretch, -30, 2);
    kick(ripple, 6, 4);
    kick(slosh, 9, 1);
    arrive();
    splash(angle, force);
  }

  function fly(dt: number) {
    if (flight <= dt) return land();
    for (const axis of [x, y]) {
      // The steady push that covers the distance in exactly the time left.
      const push =
        (2 * (axis.target - axis.value - axis.velocity * flight)) /
        (flight * flight);
      axis.value += axis.velocity * dt + (push * dt * dt) / 2;
      axis.velocity += push * dt;
    }
    flight -= dt;
    for (const ring of rings) {
      const reach = ring.width * 0.8;
      const distance = Math.hypot(x.value - ring.x, y.value - ring.y);
      const grip = 7 * Math.max(0, 1 - distance / reach);
      ring.shift[0].velocity += (x.velocity - y.velocity * ring.aside) * grip * dt;
      ring.shift[1].velocity += (y.velocity + x.velocity * ring.aside) * grip * dt;
    }
  }

  function simulate(dt: number) {
    if (flight) fly(dt);
    const pull = Math.tanh(Math.hypot(x.velocity, y.velocity) / radius / 26);
    const angle = Math.atan2(y.velocity, x.velocity);
    const aim = (pair: typeof stretch, amount: number, lobes: number) => {
      pair[0].target = amount * pull * Math.cos(lobes * angle);
      pair[1].target = amount * pull * Math.sin(lobes * angle);
    };
    aim(stretch, 0.62, 2);
    aim(tail, -0.06, 3);
    aim(ripple, 0.04, 4);
    aim(slosh, -0.18, 1);
    [scale, ...shape].forEach((part) => part.step(dt));
    rings.forEach((ring) => ring.shift.forEach((part) => part.step(dt)));
    for (const drop of drops) {
      if (drop.age >= drop.life) continue;
      drop.age += dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vx *= 1 - 7 * dt;
      drop.vy *= 1 - 7 * dt;
    }
  }

  function draw() {
    const size = radius * Math.max(scale.value, 0);
    blob.setAttribute(
      "transform",
      stretchMatrix(stretch[0].value, stretch[1].value, size, x.value, y.value),
    );
    blob.setAttribute("visibility", size > 0 ? "visible" : "hidden");
    bubbles.setAttribute(
      "transform",
      `translate(${slosh[0].value} ${slosh[1].value})`,
    );

    const points = Array.from({ length: POINTS }, (_, index) => {
      const angle = (index / POINTS) * 2 * Math.PI;
      const r =
        1 +
        tail[0].value * Math.cos(3 * angle) +
        tail[1].value * Math.sin(3 * angle) +
        ripple[0].value * Math.cos(4 * angle) +
        ripple[1].value * Math.sin(4 * angle);
      return `${(r * Math.cos(angle)).toFixed(3)} ${(r * Math.sin(angle)).toFixed(3)}`;
    });
    skin.setAttribute("d", `M${points.join("L")}Z`);

    for (const { outline, shift, width } of rings) {
      // The outline is drawn on a 28-unit grid.
      const dx = (shift[0].value * 28) / width;
      const dy = (shift[1].value * 28) / width;
      const angle = 2 * Math.atan2(dy, dx);
      const amount = Math.hypot(dx, dy) * 0.025;
      outline.setAttribute(
        "transform",
        stretchMatrix(
          amount * Math.cos(angle),
          amount * Math.sin(angle),
          1,
          dx,
          dy,
        ),
      );
    }

    for (const drop of drops) {
      const left = Math.max(0, 1 - drop.age / drop.life);
      const r = drop.size * Math.sqrt(left);
      const angle = (Math.atan2(drop.vy, drop.vx) * 180) / Math.PI;
      drop.node.setAttribute("rx", `${r * (1 + 0.8 * left)}`);
      drop.node.setAttribute("ry", `${r}`);
      drop.node.setAttribute(
        "transform",
        `translate(${drop.x} ${drop.y}) rotate(${angle})`,
      );
    }
  }

  function select(next: HTMLInputElement | null) {
    const appearing = !selected;
    selected = next;
    if (reducedMotion.matches) {
      settle();
      svg.animate([{ opacity: 0 }, {}], 150);
      return;
    }
    measure();
    // Keep outlines that are still swinging; look again if options changed.
    if (!moving) rings = findRings();
    scale.target = next ? 1 : 0;
    moving = true;
    if (next && appearing) {
      arrive();
      splash(Math.PI / 2, 0.8);
      ripple[0].velocity = 9;
    } else if (next) {
      const distance = Math.hypot(x.target - x.value, y.target - y.value);
      flight = Math.min(0.17 + distance / 2500, 0.3);
      for (const ring of rings) {
        const side = Math.random() < 0.5 ? -1 : 1;
        ring.aside = side * (1.4 + 0.9 * Math.random());
      }
    } else {
      flight = 0;
      x.velocity = y.velocity = 0;
    }
  }

  function tick(now: number) {
    frame = 0;
    const next = findSelected();
    if (next !== selected) select(next);
    if (!moving) return settle();
    measure();
    if (!flight) arrive();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      !flight &&
      [scale, ...shape].every((part) => part.resting(0.004)) &&
      rings.every(({ shift }) => shift.every((part) => part.resting(0.05))) &&
      drops.every((drop) => drop.age >= drop.life)
    ) {
      return settle();
    }
    draw();
    update();
  }

  function update() {
    frame ||= requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(() => {
    if (!moving && findSelected() === selected) settle();
  });
  resize.observe(root);
  root.querySelectorAll("label").forEach((label) => resize.observe(label));

  // A form reset changes the selection without a change event.
  document.addEventListener("reset", update);

  selected = findSelected();
  settle();
  root.dataset.jelly = "";

  return {
    /** Follows the selected radio on the next frame. */
    update,
    setSpeed(next: number) {
      speed = Math.max(next, 0.05);
    },
    /** Jiggles the jelly when someone presses the option that is already selected. */
    poke(target: Element) {
      if (!selected || selected.disabled || reducedMotion.matches) return;
      if (!target.closest("label")?.contains(selected)) return;
      stretch[0].velocity += 24;
      tail[1].velocity += 6;
      ripple[0].velocity += 6;
      moving = true;
      update();
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("reset", update);
      delete root.dataset.jelly;
    },
  };
}
