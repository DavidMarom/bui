"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Screen readers announce the progress by its name, so it must have one. */
type ProgressName =
  | { "aria-label": string; "aria-labelledby"?: string }
  | { "aria-label"?: string; "aria-labelledby": string };

export type JellyProgressProps = Omit<
  ComponentProps<"div">,
  "color" | "children" | "aria-label" | "aria-labelledby"
> &
  ProgressName & {
    /** How much is done. Leave it out while nobody knows. */
    value?: number;
    /** The value when everything is done. */
    max?: number;
    size?: "md" | "lg";
    /** Any CSS color for the jelly. */
    color?: string;
    /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
    speed?: number;
    /** Shows the bright spots on the jelly. */
    shine?: boolean;
  };

export function JellyProgress({
  value,
  max = 100,
  size = "md",
  color = "oklch(0.6 0.118 185)",
  speed = 1,
  shine = true,
  className,
  style,
  ...props
}: JellyProgressProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const jelly = useRef<Jelly>(null);
  const top = max > 0 ? max : 100;
  const now = value === undefined ? undefined : Math.min(Math.max(value, 0), top);
  const part = now === undefined ? null : now / top;

  useLayoutEffect(() => {
    const instance = createJelly(root.current!, id);
    jelly.current = instance;
    return () => instance.destroy();
  }, [id]);

  useLayoutEffect(() => jelly.current?.set(part, speed), [part, speed, id]);

  return (
    <div
      {...props}
      ref={root}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={top}
      aria-valuenow={now}
      className={join(
        "group/jelly relative w-full min-w-24 rounded-full border border-zinc-500 bg-white data-drawn:border-transparent",
        size === "lg" ? "h-12" : "h-8",
        // The ink draws the lines. It is the jelly color, darkened when needed
        // so that a pale jelly still has 3:1 contrast on white (WCAG 1.4.11).
        "[--jelly-ink:var(--jelly)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-ink:oklch(from_var(--jelly)_min(l,0.6)_min(c,0.2)_h/1)]",
        "forced-colors:border-[CanvasText]! forced-colors:[--jelly:Highlight]! forced-colors:[--jelly-ink:Highlight]!",
        className,
      )}
      style={{ "--jelly": color, ...style } as CSSProperties}
    >
      {/* A plain bar until the script draws the jelly. */}
      <div
        className="absolute inset-y-1 left-1 rounded-full bg-(--jelly) group-data-drawn/jelly:hidden rtl:right-1 rtl:left-auto"
        style={{ width: `calc((100% - 0.5rem) * ${part ?? 0.3})` }}
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible rtl:-scale-x-100"
      >
        <path
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-zinc-500 forced-colors:hidden"
        />
        <path
          fill="var(--jelly)"
          stroke="var(--jelly-ink)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <g
          fill="none"
          stroke="white"
          strokeLinecap="round"
          className={join("forced-colors:hidden", !shine && "hidden")}
        >
          <path strokeWidth={size === "lg" ? 4.5 : 3.4} opacity="0.75" />
          <path strokeWidth={size === "lg" ? 3.4 : 2.6} opacity="0.4" />
        </g>
        <g fill="var(--jelly)" className="forced-colors:hidden">
          {Array.from({ length: DROPS }, (_, index) => (
            <circle key={index} visibility="hidden" />
          ))}
        </g>
      </svg>
    </div>
  );
}

type Jelly = ReturnType<typeof createJelly>;

const STEP = 1 / 480;
const POINTS = 200;
const DROPS = 10;
/** Pixels between the tube and the jelly. */
const GAP = 4.5;
/** Seconds between two throws, while nobody knows how much is done. */
const PAUSE = 0.85;

type Point = { x: number; y: number };

/**
 * Points at equal distances along a rounded box, clockwise from the left end of
 * the top edge, each with the direction that faces out. The box starts at 0.
 */
function outline(width: number, height: number, corner: number, count: number) {
  const radius = Math.max(0, Math.min(corner, width / 2, height / 2));
  const flatX = width - 2 * radius;
  const flatY = height - 2 * radius;
  const bend = (Math.PI / 2) * radius;
  const length = 2 * (flatX + flatY) + 4 * bend;
  return Array.from({ length: count }, (_, index) => {
    let rest = (index / count) * length;
    // Each quarter is one straight side and the corner after it.
    for (let quarter = 0; ; quarter++) {
      const side = quarter % 2 ? flatY : flatX;
      if (rest > side + bend && quarter < 3) {
        rest -= side + bend;
        continue;
      }
      const angle =
        ((quarter - 1) * Math.PI) / 2 +
        (radius ? Math.max(0, rest - side) / radius : 0);
      const along = Math.min(rest, side);
      const [x, y] = [
        [radius + along, radius],
        [width - radius, radius + along],
        [width - radius - along, height - radius],
        [radius, height - radius - along],
      ][quarter];
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      return { x: x + radius * nx, y: y + radius * ny, nx, ny };
    }
  });
}

/**
 * The same box drawn with one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The seed gives each one its own drawing.
 */
function sketchBox(width: number, height: number, corner: number, seed: string) {
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
  const length = 2 * (width + height);
  const count = Math.max(40, Math.round(length / 5));
  const edge = outline(width, height, corner, count);
  const points = Array.from({ length: count + 5 }, (_, index) => {
    const { x, y, nx, ny } = edge[(3 + (hash % 5) + index) % count];
    const drawn = (index / count) * length;
    const out =
      0.7 * Math.sin(drawn / 41 + hash) +
      0.4 * Math.sin(drawn / 17 + hash * 2) +
      3 * (index / count - 0.5);
    return `${(x + nx * out).toFixed(1)} ${(y + ny * out).toFixed(1)}`;
  });
  return `M${points.join("L")}`;
}

/** A smooth closed line through the middles of the points. */
function curve(points: Point[]) {
  const write = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const last = points[points.length - 1];
  let path = `M${write((last.x + points[0].x) / 2, (last.y + points[0].y) / 2)}`;
  points.forEach(({ x, y }, index) => {
    const next = points[(index + 1) % points.length];
    path += `Q${write(x, y)} ${write((x + next.x) / 2, (y + next.y) / 2)}`;
  });
  return `${path}Z`;
}

/** An edge of the jelly, on a damped spring. */
function createEdge() {
  return {
    value: 0,
    velocity: 0,
    target: 0,
    frequency: 30,
    step(dt: number) {
      this.velocity +=
        (this.frequency ** 2 * (this.target - this.value) -
          2 * 0.6 * this.frequency * this.velocity) *
        dt;
      this.value += this.velocity * dt;
    },
    snap() {
      this.value = this.target;
      this.velocity = 0;
    },
    resting() {
      return (
        Math.abs(this.target - this.value) < 0.1 && Math.abs(this.velocity) < 4
      );
    },
  };
}

/** The skin of the jelly: a ring of points that pull on their neighbors. */
function createSkin() {
  /** How far each point is pushed out of place, and how fast it moves. */
  const push = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  return {
    push,
    /** Hits the side that faces this way. Above 0 it bulges out there. */
    hit(shape: { nx: number; ny: number }[], x: number, y: number, strength: number) {
      const facing = shape.map(({ nx, ny }) => Math.max(0, nx * x + ny * y) ** 2);
      const mean = facing.reduce((sum, value) => sum + value, 0) / POINTS;
      facing.forEach((value, index) => {
        velocity[index] += strength * (value - mean);
      });
    },
    step(dt: number) {
      let total = 0;
      for (let index = 0; index < POINTS; index++) {
        const before = (index || POINTS) - 1;
        const after = (index + 1) % POINTS;
        force[index] =
          16000 * (push[before] + push[after] - 2 * push[index]) +
          60 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
          700 * push[index] -
          8 * velocity[index];
        total += force[index];
      }
      // The jelly stays inside: what goes in here comes out there.
      const mean = total / POINTS / 2;
      for (let index = 0; index < POINTS; index++) {
        velocity[index] += (force[index] - mean) * dt;
        push[index] += velocity[index] * dt;
      }
    },
    snap() {
      push.fill(0);
      velocity.fill(0);
    },
    resting() {
      return (
        push.every((value) => Math.abs(value) < 0.05) &&
        velocity.every((value) => Math.abs(value) < 1.5)
      );
    },
  };
}

/** Drops that fly off the jelly and shrink. */
function createDrops(nodes: Iterable<Element>) {
  const drops = Array.from(nodes, (node) => ({
    node,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 0,
    age: 1,
    life: 1,
  }));
  return {
    /** Throws the drops from the end of the jelly at x, between two heights. */
    throw(x: number, top: number, bottom: number, way: number, force: number) {
      drops.forEach((drop, index) => {
        const side = index % 2 ? 1 : -1;
        const angle = side * (0.3 + 1.1 * Math.random());
        const speed = (110 + 190 * Math.random()) * force;
        Object.assign(drop, {
          x: x - way * 4,
          y: (top + bottom) / 2 + (side * (bottom - top)) / 3,
          vx: way * Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: (1.4 + 2.6 * Math.random()) * Math.sqrt(force),
          life: 0.28 + 0.22 * Math.random(),
          age: 0,
        });
      });
    },
    step(dt: number) {
      for (const drop of drops) {
        if (drop.age >= drop.life) continue;
        drop.age += dt;
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
        drop.vx *= 1 - 5 * dt;
        drop.vy = drop.vy * (1 - 5 * dt) + 420 * dt;
      }
    },
    draw() {
      for (const { node, x, y, size, age, life } of drops) {
        const left = age >= life ? 0 : 1 - (age / life) ** 3;
        node.setAttribute("visibility", left ? "visible" : "hidden");
        if (!left) continue;
        node.setAttribute("r", (size * left).toFixed(2));
        node.setAttribute("cx", x.toFixed(2));
        node.setAttribute("cy", y.toFixed(2));
      }
    },
    snap() {
      drops.forEach((drop) => (drop.age = drop.life));
    },
    resting() {
      return drops.every((drop) => drop.age >= drop.life);
    },
  };
}

/**
 * Squeezes the jelly through a hand-drawn tube. The front surges past each new
 * value, wobbles back and throws drops, and hits the end of the tube when
 * everything is done. Without a value, the jelly is flung from end to end.
 */
function createJelly(root: HTMLElement, seed: string) {
  const svg = root.lastElementChild as SVGSVGElement;
  const [tube, body, light, splashes] = svg.children;
  const [glint, glow] = light.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const left = createEdge();
  const right = createEdge();
  /** How far the jelly knocks the tube along. */
  const knock = createEdge();
  const skin = createSkin();
  let shape: ReturnType<typeof outline> = [];
  const drops = createDrops(splashes.children);

  /** From 0 to 1, or null while nobody knows. Undefined before the first value. */
  let part: number | null | undefined;
  let speed = 1;
  let width = 0;
  let height = 0;
  /** The direction of the front, until it gets to its place. */
  let way = 0;
  /** Where the jelly was last thrown, and seconds until the next throw. */
  let atEnd = false;
  let wait = 0;
  let pulse: Animation | undefined;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function aim() {
    const room = width - 2 * GAP;
    if (part == null) {
      const long = Math.max((height - 2 * GAP) * 1.5, room * 0.26);
      left.target = atEnd ? width - GAP - long : GAP;
      right.target = left.target + long;
    } else {
      left.target = GAP;
      right.target = GAP + room * part;
    }
  }

  function measure() {
    width = root.offsetWidth;
    height = root.offsetHeight;
    const corner = parseFloat(getComputedStyle(root).borderTopLeftRadius) || 0;
    if (width) tube.setAttribute("d", sketchBox(width, height, corner, seed));
    aim();
  }

  function settle() {
    moving = false;
    last = pending = way = 0;
    aim();
    [left, right, knock].forEach((edge) => edge.snap());
    skin.snap();
    drops.snap();
    draw();
  }

  /** Sends the jelly to its new place, with the front edge ahead of the back. */
  function push(from: number, to: number) {
    way = Math.sign(to - from);
    const loose = part == null;
    left.frequency = loose ? (way > 0 ? 13 : 22) : 30;
    right.frequency = loose ? (way > 0 ? 22 : 13) : 24;
  }

  function land(edge: typeof left) {
    const force = Math.tanh(Math.abs(edge.velocity) / 700);
    const full = part === 1 || part == null;
    skin.hit(shape, way, 0, (full ? -330 : 480) * force);
    if (full) {
      knock.velocity += 210 * force * way;
      // The end of the tube stops it.
      edge.velocity *= -0.25;
    }
    if (force > 0.15 && (way > 0 || part == null)) {
      const gap = height / 4;
      drops.throw(edge.target, gap, height - gap, way, full ? force : force * 0.7);
    }
    way = 0;
  }

  function simulate(dt: number) {
    if (part == null) {
      wait -= dt;
      if (wait <= 0) {
        wait = PAUSE;
        atEnd = !atEnd;
        const from = left.target;
        aim();
        push(from, left.target);
      }
    }
    left.step(dt);
    right.step(dt);
    knock.step(dt);
    const edge = way < 0 && part == null ? left : right;
    if (way && (edge.target - edge.value) * way <= 0) land(edge);
    skin.step(dt);
    drops.step(dt);
  }

  function draw() {
    const long = Math.max(0, right.value - left.value);
    const shown = long > 0.5 ? "visible" : "hidden";
    body.setAttribute("visibility", shown);
    light.setAttribute("visibility", shown);
    tube.setAttribute("transform", `translate(${knock.value.toFixed(2)} 0)`);
    drops.draw();
    if (long <= 0.5) return;

    // A small amount is a round drop. A fast jelly is longer and thinner.
    const fast = Math.tanh(Math.abs(right.velocity) / 1400);
    const high = Math.min(long, (height - 2 * GAP) * (1 - 0.3 * fast));
    const x = left.value + knock.value;
    const y = (height - high) / 2;
    shape = outline(long, high, high / 2, POINTS);
    const limit = high * 0.2;
    const ring = (inset: number) =>
      shape.map((point, index) => {
        const out = limit * Math.tanh(skin.push[index] / limit) - inset;
        // The tube holds the back end still.
        const free = part == null ? 1 : Math.min(1, point.x / high);
        return {
          x: x + point.x + point.nx * (out * free - inset * (1 - free)),
          y: y + point.y + point.ny * (out * free - inset * (1 - free)),
        };
      });
    body.setAttribute("d", curve(ring(0)));
    const inside = ring(high * 0.24);
    const arc = (from: number, to: number) =>
      inside
        .filter((_, index) => {
          const { nx, ny } = shape[index];
          const angle = (Math.atan2(ny, nx) + 2 * Math.PI) % (2 * Math.PI);
          return angle >= from && angle <= to;
        })
        .map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`)
        .join("L");
    const [upper, lower] = [arc(3.5, 4.4), arc(0.4, 1.1)];
    glint.setAttribute("d", upper && `M${upper}`);
    glow.setAttribute("d", lower && `M${lower}`);
  }

  function tick(now: number) {
    frame = 0;
    if (reducedMotion.matches) return rest();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      part != null &&
      [left, right, knock].every((edge) => edge.resting()) &&
      skin.resting() &&
      drops.resting()
    ) {
      return settle();
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  /** The calm version: it goes to its place at once, and fades while it waits. */
  function rest() {
    cancelAnimationFrame(frame);
    frame = 0;
    settle();
    if (part === null) {
      left.target = GAP;
      right.target = width - GAP;
      left.snap();
      right.snap();
      draw();
      pulse ??= svg.children[1].animate([{ opacity: 0.25 }, { opacity: 0.75 }], {
        duration: 1400,
        direction: "alternate",
        iterations: Infinity,
        easing: "ease-in-out",
      });
      light.setAttribute("visibility", "hidden");
    }
  }

  function start() {
    pulse?.cancel();
    pulse = undefined;
    if (part === undefined) return;
    if (reducedMotion.matches) return rest();
    if (!moving) last = 0;
    moving = true;
    frame ||= requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(() => {
    measure();
    if (!moving) settle();
    if (reducedMotion.matches) start();
  });
  resize.observe(root, { box: "border-box" });
  reducedMotion.addEventListener("change", start);
  measure();
  root.dataset.drawn = "";

  return {
    set(next: number | null, nextSpeed: number) {
      speed = Math.max(nextSpeed, 0.05);
      if (next === part) return;
      const first = part === undefined;
      const from = right.target;
      part = next;
      wait = 0;
      aim();
      if (first) settle();
      if (!first || next === null) {
        push(from, right.target);
        start();
      }
    },
    destroy() {
      cancelAnimationFrame(frame);
      pulse?.cancel();
      resize.disconnect();
      reducedMotion.removeEventListener("change", start);
      delete root.dataset.drawn;
    },
  };
}
