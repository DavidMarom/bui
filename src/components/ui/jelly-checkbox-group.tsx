"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";

type Size = "md" | "lg";

type GroupContext = {
  name?: string;
  value?: string[];
  defaultValue?: string[];
  disabled?: boolean;
  size: Size;
  toggle: (value: string, checked: boolean) => void;
};

const Context = createContext<GroupContext | null>(null);

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Screen readers announce the group by its name, so it must have one. */
type GroupName =
  | { "aria-label": string; "aria-labelledby"?: string }
  | { "aria-label"?: string; "aria-labelledby": string };

export type JellyCheckboxGroupProps = Omit<
  ComponentProps<"div">,
  "defaultValue" | "color" | "aria-label" | "aria-labelledby"
> &
  GroupName & {
  /** The checked values. Set it to control the group; use [] for none. */
  value?: string[];
  /** The values checked at first, when the group is not controlled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The field name in a form. Each checked box sends its own value. */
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
  /** At least one box must be checked before the form can be sent. */
  required?: boolean;
  /** What the browser says when `required` is not met. */
  requiredMessage?: string;
};

export function JellyCheckboxGroup({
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
  requiredMessage = "Choose at least one option.",
  className,
  style,
  children,
  onChange,
  onPointerDown,
  ...props
}: JellyCheckboxGroupProps) {
  const root = useRef<HTMLDivElement>(null);
  const jelly = useRef<Jelly>(null);

  useLayoutEffect(() => {
    const instance = createJelly(root.current!);
    jelly.current = instance;
    return () => instance.destroy();
  }, []);

  // The checked boxes or the layout may have changed with any render.
  useEffect(() => {
    jelly.current?.setSpeed(speed);
    jelly.current?.setRequired(required ? requiredMessage : "");
    jelly.current?.update();
  });

  function toggle(option: string, checked: boolean) {
    const boxes = findInputs(root.current!);
    const shown = boxes.map((input) => input.value);
    onValueChange?.([
      // Keep controlled values that have no box now, such as in a filtered list.
      ...(value ?? []).filter((item) => !shown.includes(item)),
      ...boxes
        .filter((box) => (box.value === option ? checked : box.checked))
        .map((box) => box.value),
    ]);
  }

  return (
    <Context
      value={{ name, value, defaultValue, disabled, size, toggle }}
    >
      <div
        ref={root}
        role="group"
        aria-disabled={disabled}
        className={join(
          "group/jelly relative flex text-zinc-900",
          // The ink draws the lines. It is the jelly color, darkened when needed
          // so that a pale jelly still has 3:1 contrast on white (WCAG 1.4.11).
          "[--jelly-ink:var(--jelly)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-ink:oklch(from_var(--jelly)_min(l,0.6)_min(c,0.2)_h/1)]",
          // The tick is white, or dark when the jelly is too pale for white.
          "[--jelly-tick:white] supports-[color:oklch(from_red_l_c_h)]:[--jelly-tick:oklch(from_var(--jelly)_clamp(0.25,(0.64-l)*1000,1)_0_h/1)]",
          "forced-colors:[--jelly:Highlight]! forced-colors:[--jelly-ink:Highlight]! forced-colors:[--jelly-tick:HighlightText]!",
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
          // Here and not on the template, because the copies don't follow React.
          data-shine={shine || undefined}
          className="group/drawing pointer-events-none absolute top-0 left-0 overflow-visible"
        >
          {/* The script fills this with one copy of the blob below for each box. */}
          <g />
          <g fill="var(--jelly)">
            {Array.from({ length: DROPS }, (_, index) => (
              <ellipse key={index} />
            ))}
          </g>
          <g visibility="hidden">
            <path
              fill="var(--jelly)"
              stroke="var(--jelly-ink)"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            <g fill="white" className="group-not-data-shine/drawing:hidden">
              <ellipse
                cx="-0.56"
                cy="-0.62"
                rx="0.27"
                ry="0.14"
                transform="rotate(-32 -0.56 -0.62)"
                opacity="0.75"
              />
              <circle cx="0.62" cy="0.44" r="0.13" opacity="0.4" />
              <circle cx="0.4" cy="0.7" r="0.08" opacity="0.4" />
            </g>
            <Tick />
          </g>
        </svg>
      </div>
    </Context>
  );
}

/** A tick in one pen stroke. The dash lets the script draw it from its start. */
function Tick() {
  return (
    <path
      d="M-0.52 0.06C-0.38 0.16 -0.24 0.32 -0.13 0.5C0.04 0.1 0.26 -0.24 0.56 -0.5"
      fill="none"
      stroke="var(--jelly-tick)"
      strokeWidth="0.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength="1"
      strokeDasharray="1 2"
    />
  );
}

export type JellyCheckboxProps = Omit<
  ComponentProps<"input">,
  "type" | "name" | "size" | "checked" | "defaultChecked" | "value"
> & { value: string };

/** One option. `className` styles the label; other props go to the checkbox input. */
export function JellyCheckbox({
  value,
  disabled,
  className,
  children,
  onChange,
  ...props
}: JellyCheckboxProps) {
  const group = useContext(Context);
  if (!group) {
    throw new Error("JellyCheckbox must be inside a JellyCheckboxGroup.");
  }

  const checked =
    group.value === undefined
      ? { defaultChecked: group.defaultValue?.includes(value) }
      : { checked: group.value.includes(value) };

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
          data-jelly-box=""
          type="checkbox"
          name={group.name}
          value={value}
          disabled={group.disabled || disabled}
          onChange={(event) => {
            onChange?.(event);
            group.toggle(value, event.target.checked);
          }}
          className={join(
            "peer/box col-start-1 row-start-1 m-0 cursor-[inherit] appearance-none",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--jelly-ink)",
            group.size === "lg" ? "size-11 rounded-xl" : "size-7 rounded-lg",
          )}
        />
        <svg
          aria-hidden="true"
          viewBox="-14 -14 28 28"
          className={join(
            "pointer-events-none col-start-1 row-start-1 overflow-visible stroke-zinc-500 transition-[stroke] duration-100",
            "peer-[:enabled:hover:not(:checked)]/box:stroke-zinc-800 peer-disabled/box:stroke-zinc-300 peer-checked/box:stroke-(--jelly-ink)",
            "forced-colors:stroke-[CanvasText] forced-colors:peer-checked/box:stroke-[Highlight] forced-colors:peer-disabled/box:stroke-[GrayText]",
            // A still jelly until the script draws the real one.
            "group-not-data-jelly/jelly:peer-checked/box:[--still:1]",
            group.size === "lg" ? "size-11 stroke-[1.3]" : "size-7 stroke-[1.6]",
          )}
        >
          <g>
            <path d={sketchBox(value)} className="fill-white forced-colors:fill-[Canvas]" strokeLinecap="round" />
          </g>
          <g opacity="var(--still, 0)" transform="scale(9)">
            <rect
              x="-1"
              y="-1"
              width="2"
              height="2"
              rx="0.45"
              fill="var(--jelly)"
              strokeWidth="0"
            />
            <Tick />
          </g>
        </svg>
      </span>
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </label>
  );
}

/** How far a square with round corners reaches at an angle. Its sides are at 1. */
function squareReach(angle: number, sharpness: number) {
  return (
    (Math.abs(Math.cos(angle)) ** sharpness +
      Math.abs(Math.sin(angle)) ** sharpness) **
    (-1 / sharpness)
  );
}

/**
 * A box drawn with one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The seed gives each option its own drawing.
 */
function sketchBox(seed: string) {
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
  const start = hash % 6.28;
  const points = Array.from({ length: 97 }, (_, index) => {
    const turn = (index / 96) * 6.75;
    const angle = start + turn;
    const r =
      squareReach(angle + 0.03 * Math.sin(hash), 7) *
      (11.9 +
        0.3 * Math.sin(2 * angle + hash) +
        0.25 * Math.sin(3 * angle + hash * 2) +
        0.28 * (turn - 3.4));
    return `${(r * Math.cos(angle)).toFixed(2)} ${(r * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join("L")}`;
}

function findInputs(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll<HTMLInputElement>("input[data-jelly-box]"),
  );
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
const POINTS = 48;
const DROPS = 27;
/** Seconds that the pen needs to draw a tick. */
const TICK = 0.12;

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

/** One checkbox and its blob of jelly. */
function createBox(input: HTMLInputElement, node: Element) {
  const [skin, bubbles, tick] = node.children;
  const pair = (frequency: number, damping: number) => [
    spring(frequency, damping),
    spring(frequency, damping),
  ];
  return {
    input,
    outline: input.parentElement!.querySelector("svg > g")!,
    node,
    skin,
    bubbles,
    tick,
    checked: input.checked,
    /** The middle of the box, and its width. */
    home: { x: 0, y: 0 },
    width: 0,
    /** The blob. */
    x: { value: 0, velocity: 0 },
    y: { value: 0, velocity: 0 },
    scale: spring(48, 0.5),
    /** 0 is a round drop and 1 fills the box. */
    square: spring(52, 0.3),
    // Each pair is a direction: stretch along it, a tapered tail, and ripples.
    stretch: pair(46, 0.15),
    tail: pair(60, 0.12),
    ripple: pair(72, 0.1),
    slosh: pair(38, 0.2),
    /** How much of the tick is drawn. */
    drawn: 0,
    /** Seconds until the blob lands. */
    flight: 0,
    /** How far the box is knocked out of its place. */
    shift: pair(30, 0.25),
    /** How hard a passing blob shoves it aside: to one side below 0, to the other above. */
    aside: 0,
  };
}

interface Box extends ReturnType<typeof createBox> {
  /** The checked box that the blob flies back to after this one is unchecked. */
  host?: Box;
}

function springsOf(box: Box) {
  return [
    box.scale,
    box.square,
    ...box.stretch,
    ...box.tail,
    ...box.ripple,
    ...box.slosh,
  ];
}

/**
 * Draws each checked box as a blob of jelly. The blobs behave like one mass:
 * a new one splits off the nearest checked box, shoots across as a drop and
 * splats into its own box. An unchecked one flies back and is swallowed. With
 * no other checked box, the blob swells up in place, or bursts.
 */
function createJelly(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>(":scope > svg")!;
  const [layer, splashes, template] = svg.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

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

  let boxes: Box[] = [];
  let nextDrop = 0;
  let speed = 1;
  let requiredMessage = "";
  let flagged: HTMLInputElement | undefined;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  /** Matches the blobs to the checkboxes, which can come and go, and measures them. */
  function measure() {
    const inputs = findInputs(root);
    for (const box of boxes) {
      if (!inputs.includes(box.input)) box.node.remove();
    }
    boxes = inputs.map((input) => {
      const known = boxes.find((box) => box.input === input);
      if (known) return known;
      const node = template.cloneNode(true) as Element;
      layer.append(node);
      return createBox(input, node) as Box;
    });
    for (const box of boxes) {
      const { input } = box;
      box.width = input.offsetWidth;
      box.home.x = input.offsetLeft + input.offsetWidth / 2;
      box.home.y = input.offsetTop + input.offsetHeight / 2;
      box.node.setAttribute("opacity", input.disabled ? "0.4" : "1");
    }
  }

  /** The browser has no "at least one" rule for checkboxes, so set the error by hand. */
  function validate() {
    const inputs = findInputs(root).filter((input) => !input.disabled);
    const missing =
      requiredMessage &&
      !findInputs(root).some((input) => input.checked && !input.disabled);
    const next = missing ? inputs[0] : undefined;
    if (flagged && flagged !== next) flagged.setCustomValidity("");
    next?.setCustomValidity(requiredMessage);
    flagged = next;
  }

  /** Where the blob belongs now. It follows a box that is knocked out of its place. */
  function goal(box: Box) {
    const { home, shift } = box.host ?? box;
    return { x: home.x + shift[0].value, y: home.y + shift[1].value };
  }

  function arrive(box: Box) {
    const { x, y } = goal(box);
    box.flight = 0;
    box.x.value = x;
    box.y.value = y;
    box.x.velocity = box.y.velocity = 0;
  }

  /** Puts the blob in its final state, with no motion. */
  function rest(box: Box) {
    box.checked = box.input.checked;
    box.host = undefined;
    springsOf(box).forEach((part) => part.snap(0));
    box.shift.forEach((part) => part.snap(0));
    box.scale.snap(box.checked ? 1 : 0);
    box.square.snap(1);
    box.drawn = box.checked ? 1 : 0;
    arrive(box);
  }

  function settle() {
    moving = false;
    last = pending = 0;
    measure();
    boxes.forEach(rest);
    drops.forEach((drop) => (drop.age = drop.life));
    draw();
  }

  /** Throws drops from the blob, mostly to the sides of the direction of impact. */
  function splash({ x, y, width }: Box, angle: number, force: number) {
    const radius = width * 0.34;
    for (let index = 0; index < 9; index++) {
      const drop = drops[nextDrop++ % DROPS];
      const side = index % 2 ? 1 : -1;
      const direction = angle + side * (0.5 + 2 * Math.random());
      const push = radius * (11 + 15 * Math.random()) * force;
      drop.vx = Math.cos(direction) * push;
      drop.vy = Math.sin(direction) * push;
      drop.x = x.value + Math.cos(direction) * radius * 0.8;
      drop.y = y.value + Math.sin(direction) * radius * 0.8;
      drop.size = radius * (0.13 + 0.17 * Math.random());
      drop.life = 0.2 + 0.16 * Math.random();
      drop.age = 0;
    }
  }

  function kick(pair: Box["stretch"], amount: number, angle: number) {
    pair[0].velocity += amount * Math.cos(angle);
    pair[1].velocity += amount * Math.sin(angle);
  }

  function launch(box: Box) {
    const { x, y } = goal(box);
    const distance = Math.hypot(x - box.x.value, y - box.y.value);
    box.flight = Math.min(0.17 + distance / 2500, 0.3);
    box.scale.target = 0.86;
    box.square.target = 0;
    // Drops pass under the jelly in other boxes, so that every tick stays visible.
    layer.prepend(box.node);
    for (const other of boxes) {
      const side = Math.random() < 0.5 ? -1 : 1;
      other.aside = side * (1.4 + 0.9 * Math.random());
    }
  }

  function land(box: Box) {
    const { x, y, width, host } = box;
    const angle = Math.atan2(y.velocity, x.velocity);
    const force = Math.tanh(Math.hypot(x.velocity, y.velocity) / width / 17);
    arrive(box);
    splash(box, angle, force);
    const hit = host ?? box;
    kick(hit.shift, 5 * width * force, angle);
    if (host) {
      // Swallowed: the host swells with what it takes in.
      box.host = undefined;
      box.scale.snap(0);
      if (!host.checked) return;
      host.scale.velocity += 13 * force;
    }
    kick(hit.stretch, -30 * force, 2 * angle);
    kick(hit.ripple, 6 * force, 4 * angle);
    kick(hit.slosh, 9 * force, angle);
    if (hit !== box) return;
    box.scale.target = 1;
    box.square.target = 1;
  }

  function nearest(box: Box, others: Box[]) {
    const distance = ({ home }: Box) =>
      Math.hypot(home.x - box.home.x, home.y - box.home.y);
    return others
      .filter((other) => other !== box)
      .sort((a, b) => distance(a) - distance(b))[0] as Box | undefined;
  }

  function check(box: Box, source: Box | undefined) {
    box.checked = true;
    box.host = undefined;
    if (box.flight) return launch(box);
    if (!source) {
      arrive(box);
      box.square.snap(0);
      box.square.target = 1;
      box.scale.target = 1;
      box.ripple[0].velocity = 9;
      splash(box, Math.PI / 2, 0.8);
      return;
    }
    box.x = { value: source.x.value, velocity: 0 };
    box.y = { value: source.y.value, velocity: 0 };
    box.scale.snap(0.8);
    box.square.snap(1);
    launch(box);
    const angle = Math.atan2(
      box.home.y - source.home.y,
      box.home.x - source.home.x,
    );
    // The source leans after the drop that it lost, and is smaller for a moment.
    kick(source.stretch, 17, 2 * angle);
    kick(source.shift, 3.5 * box.width, angle);
    source.scale.velocity -= 12;
  }

  function uncheck(box: Box, host: Box | undefined) {
    box.checked = false;
    if (host) {
      box.host = host;
      launch(box);
      return;
    }
    splash(box, -Math.PI / 2, 1);
    box.scale.target = 0;
    // A drop that is still in the air bursts there.
    if (box.flight) box.scale.snap(0);
    box.host = undefined;
    box.flight = 0;
  }

  /** Starts the motion for each box that changed since the last frame. */
  function follow() {
    const changed = boxes.filter((box) => box.checked !== box.input.checked);
    if (!changed.length) return;
    if (reducedMotion.matches) {
      settle();
      for (const { checked, node } of changed) {
        if (checked) node.animate([{ opacity: 0 }, {}], 150);
      }
      return;
    }
    const staying = boxes.filter((box) => box.checked && box.input.checked);
    const hosts = boxes.filter((box) => box.input.checked);
    for (const box of changed) {
      if (box.input.checked) check(box, nearest(box, staying));
      else uncheck(box, nearest(box, hosts));
    }
    moving = true;
  }

  function fly(box: Box, dt: number) {
    if (box.flight <= dt) return land(box);
    const { x, y, flight } = box;
    const end = goal(box);
    for (const [axis, target] of [[x, end.x], [y, end.y]] as const) {
      // The steady push that covers the distance in exactly the time left.
      const push =
        (2 * (target - axis.value - axis.velocity * flight)) /
        (flight * flight);
      axis.value += axis.velocity * dt + (push * dt * dt) / 2;
      axis.velocity += push * dt;
    }
    box.flight -= dt;
    // Boxes on the way are dragged along and shoved aside, with their jelly.
    for (const other of boxes) {
      if (other === (box.host ?? box)) continue;
      const distance = Math.hypot(
        x.value - other.home.x,
        y.value - other.home.y,
      );
      const grip = 7 * Math.max(0, 1 - distance / (other.width * 0.8)) * dt;
      other.shift[0].velocity += (x.velocity - y.velocity * other.aside) * grip;
      other.shift[1].velocity += (y.velocity + x.velocity * other.aside) * grip;
    }
  }

  function simulate(dt: number) {
    for (const box of boxes) {
      const { x, y, width } = box;
      if (box.flight) fly(box, dt);
      else arrive(box);
      const pull = Math.tanh(Math.hypot(x.velocity, y.velocity) / width / 9);
      const angle = Math.atan2(y.velocity, x.velocity);
      const aim = (pair: Box["stretch"], amount: number, lobes: number) => {
        pair[0].target = amount * pull * Math.cos(lobes * angle);
        pair[1].target = amount * pull * Math.sin(lobes * angle);
      };
      aim(box.stretch, 0.62, 2);
      aim(box.tail, -0.06, 3);
      aim(box.ripple, 0.04, 4);
      aim(box.slosh, -0.18, 1);
      springsOf(box).forEach((part) => part.step(dt));
      box.shift.forEach((part) => part.step(dt));
      // The tick waits for the landing, and goes away faster than it came.
      const pen = box.checked && !box.flight ? dt / TICK : (-3 * dt) / TICK;
      box.drawn = Math.min(Math.max(box.drawn + pen, 0), 1);
    }
    for (const drop of drops) {
      if (drop.age >= drop.life) continue;
      drop.age += dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vx *= 1 - 7 * dt;
      drop.vy *= 1 - 7 * dt;
    }
  }

  function drawBox(box: Box) {
    const { stretch, tail, ripple, slosh, shift, width } = box;
    const size = width * 0.34 * Math.max(box.scale.value, 0);
    box.node.setAttribute(
      "transform",
      stretchMatrix(
        stretch[0].value,
        stretch[1].value,
        size,
        box.x.value,
        box.y.value,
      ),
    );
    box.node.setAttribute("visibility", size > 0 ? "visible" : "hidden");
    box.bubbles.setAttribute(
      "transform",
      `translate(${slosh[0].value} ${slosh[1].value})`,
    );
    // With no dash left to draw, the round cap would still leave a dot.
    box.tick.setAttribute("opacity", box.drawn ? "1" : "0");
    box.tick.setAttribute("stroke-dashoffset", `${1 - box.drawn}`);

    const points = Array.from({ length: POINTS }, (_, index) => {
      const angle = (index / POINTS) * 2 * Math.PI;
      const r =
        1 +
        (squareReach(angle, 5) - 1) * box.square.value +
        tail[0].value * Math.cos(3 * angle) +
        tail[1].value * Math.sin(3 * angle) +
        ripple[0].value * Math.cos(4 * angle) +
        ripple[1].value * Math.sin(4 * angle);
      return `${(r * Math.cos(angle)).toFixed(3)} ${(r * Math.sin(angle)).toFixed(3)}`;
    });
    box.skin.setAttribute("d", `M${points.join("L")}Z`);

    // The outline is drawn on a 28-unit grid.
    const dx = (shift[0].value * 28) / width;
    const dy = (shift[1].value * 28) / width;
    const angle = 2 * Math.atan2(dy, dx);
    const amount = Math.hypot(dx, dy) * 0.025;
    box.outline.setAttribute(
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

  function draw() {
    // A hidden group has no width, and nothing to draw.
    boxes.forEach((box) => box.width && drawBox(box));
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

  function tick(now: number) {
    frame = 0;
    validate();
    const known = boxes;
    measure();
    // A box that was just added starts in its final state.
    boxes.forEach((box) => known.includes(box) || rest(box));
    follow();
    if (!moving) return settle();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      boxes.every(
        (box) =>
          !box.flight &&
          (!box.checked || box.drawn === 1) &&
          springsOf(box).every((part) => part.resting(0.004)) &&
          box.shift.every((part) => part.resting(0.05)),
      ) &&
      drops.every((drop) => drop.age >= drop.life)
    ) {
      return settle();
    }
    draw();
    schedule();
  }

  function schedule() {
    frame ||= requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(() => {
    // Labels can be added later, and each one can move the boxes after it.
    root.querySelectorAll("label").forEach((label) => resize.observe(label));
    if (!moving) schedule();
  });
  resize.observe(root);

  // A form reset changes the boxes without a change event.
  document.addEventListener("reset", schedule);

  settle();
  root.dataset.jelly = "";

  return {
    /** Follows the checkboxes on the next frame. */
    update() {
      validate();
      schedule();
    },
    setSpeed(next: number) {
      speed = Math.max(next, 0.05);
    },
    setRequired(message: string) {
      requiredMessage = message;
    },
    /** Jiggles the jelly under a press, before the box lets go of it. */
    poke(target: Element) {
      const label = target.closest("label");
      const box = boxes.find(({ input }) => label?.contains(input));
      if (!box?.checked || box.input.disabled || reducedMotion.matches) return;
      box.stretch[0].velocity += 24;
      box.tail[1].velocity += 6;
      box.ripple[0].velocity += 6;
      moving = true;
      schedule();
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      document.removeEventListener("reset", schedule);
      flagged?.setCustomValidity("");
      layer.replaceChildren();
      delete root.dataset.jelly;
    },
  };
}
