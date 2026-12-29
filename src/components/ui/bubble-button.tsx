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

export type BubbleButtonProps = Omit<ComponentProps<"button">, "color"> & {
  /** Any CSS color for the bubble. */
  color?: string;
  size?: "md" | "lg";
  /** Bursts the bubble on each click, then blows a new one. When false, it only wobbles. */
  pop?: boolean;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots and the rainbow rim. */
  shine?: boolean;
};

export function BubbleButton({
  color = "oklch(0.62 0.16 255)",
  size = "md",
  pop = true,
  speed = 1,
  shine = true,
  type = "button",
  className,
  style,
  children,
  ...props
}: BubbleButtonProps) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const bubble = useRef<Bubble>(null);

  useLayoutEffect(() => {
    const instance = createBubble(svg.current!);
    bubble.current = instance;
    return () => instance.destroy();
  }, []);

  useLayoutEffect(() => bubble.current?.set({ pop, speed }), [pop, speed]);

  // A new class can change the corners but not the size.
  useLayoutEffect(() => bubble.current?.refresh(), [className]);

  return (
    <button
      type={type}
      className={join(
        "group/bubble relative inline-flex cursor-pointer touch-manipulation items-center justify-center rounded-full border text-center font-medium text-zinc-900 select-none",
        size === "lg"
          ? "min-h-14 px-8 py-3 text-lg"
          : "min-h-11 px-6 py-2 text-base",
        // The ink draws the line. It is the bubble color, darkened when needed
        // so that a pale bubble still has 3:1 contrast on white (WCAG 1.4.11).
        // The tint is lightened when needed, so that the text stays readable.
        "[--bubble-ink:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-ink:oklch(from_var(--bubble)_min(l,0.6)_min(c,0.2)_h/1)]",
        "[--bubble-tint:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-tint:oklch(from_var(--bubble)_max(l,0.55)_c_h/1)]",
        "[--bubble-depth:34%] hover:[--bubble-depth:44%] active:[--bubble-depth:52%]",
        "disabled:cursor-not-allowed disabled:text-zinc-500 disabled:[--bubble-depth:12%] disabled:[--bubble-ink:var(--color-zinc-300)] disabled:[--bubble-tint:var(--color-zinc-400)]",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--bubble-ink)",
        // A plain pill shows until the script draws the bubble. In high contrast
        // mode the transparent border gets the system color.
        "border-(--bubble-ink) bg-[color-mix(in_oklab,var(--bubble-tint)_24%,white)] data-drawn:border-transparent data-drawn:bg-transparent",
        "forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace] forced-colors:text-[ButtonText] forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText]",
        className,
      )}
      style={{ "--bubble": color, ...style } as CSSProperties}
      {...props}
    >
      <svg
        ref={svg}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
      >
        <defs>
          <radialGradient id={`${id}film`} r="0.6">
            <stop
              offset="0.35"
              stopColor="color-mix(in oklab, var(--bubble-tint) 10%, white)"
            />
            <stop
              offset="1"
              stopColor="color-mix(in oklab, var(--bubble-tint) var(--bubble-depth), white)"
            />
          </radialGradient>
          <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="oklch(from var(--bubble) 0.84 0.13 calc(h + 100))" />
            <stop offset="0.35" stopColor="oklch(from var(--bubble) 0.84 0.13 calc(h + 40))" />
            <stop offset="0.65" stopColor="oklch(from var(--bubble) 0.84 0.13 calc(h - 40))" />
            <stop offset="1" stopColor="oklch(from var(--bubble) 0.84 0.13 calc(h - 110))" />
          </linearGradient>
        </defs>
        <path fill={`url(#${id}film)`} />
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={join(
            "group-disabled/bubble:opacity-0",
            !shine && "hidden",
          )}
        >
          <path stroke={`url(#${id}rim)`} strokeWidth="3" opacity="0.8" />
          <path stroke="white" strokeWidth="4" />
          <path stroke="white" strokeWidth="3" opacity="0.8" />
        </g>
        <path
          fill="none"
          stroke="var(--bubble-ink)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g
          fill="color-mix(in oklab, var(--bubble-tint) 30%, white)"
          stroke="var(--bubble-ink)"
          strokeWidth="1.4"
        >
          {Array.from({ length: DROPS }, (_, index) => (
            <circle key={index} />
          ))}
        </g>
      </svg>
      <span className="relative inline-flex min-w-0 items-center justify-center gap-2 wrap-anywhere">
        {children}
      </span>
    </button>
  );
}

type Bubble = ReturnType<typeof createBubble>;
type Point = { x: number; y: number };

const STEP = 1 / 480;
const POINTS = 96;
const DROPS = 18;
/** How far from the wall the cursor still pushes it, in pixels. */
const REACH = 20;
/** Seconds for the hole to run across the whole bubble. */
const BURST = 0.08;
/** Seconds between the pop and the first breath of the new bubble. */
const PAUSE = 0.15;

/**
 * Points at equal distances along a rounded box, clockwise from the left end of
 * the top edge, each with the direction that faces out. The box is centered on 0.
 */
function outline(width: number, height: number, corner: number) {
  const radius = Math.min(corner, width / 2, height / 2);
  const flatX = width - 2 * radius;
  const flatY = height - 2 * radius;
  const bend = (Math.PI / 2) * radius;
  const length = 2 * (flatX + flatY) + 4 * bend;
  return Array.from({ length: POINTS }, (_, index) => {
    let rest = (index / POINTS) * length;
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
      const [cornerX, cornerY] = [
        [-flatX / 2 + along, -flatY / 2],
        [flatX / 2, -flatY / 2 + along],
        [flatX / 2 - along, flatY / 2],
        [-flatX / 2, flatY / 2 - along],
      ][quarter];
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      return { x: cornerX + radius * nx, y: cornerY + radius * ny, nx, ny };
    }
  });
}

const write = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;

/** A smooth line through the middles of the points. */
function curve(points: Point[], closed: boolean) {
  if (points.length < 3) return "";
  const middle = (a: Point, b: Point) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });
  const last = points[points.length - 1];
  let path = `M${write(closed ? middle(last, points[0]) : points[0])}`;
  for (let index = 0; index < points.length - (closed ? 0 : 1); index++) {
    const next = points[(index + 1) % points.length];
    path += `Q${write(points[index])} ${write(middle(points[index], next))}`;
  }
  return closed ? `${path}Z` : path;
}

/**
 * Draws the button as a soap bubble. Its wall is a ring of points that pull on
 * their neighbors, with a fixed amount of air inside, so a dent in one place
 * travels around and bulges out in another. The cursor drags the wall along as
 * it goes in and out. A click tears a hole that runs across the bubble and
 * throws drops, and then a new bubble grows around the text.
 */
function createBubble(svg: SVGSVGElement) {
  const button = svg.parentElement as HTMLButtonElement;
  const label = svg.nextElementSibling as HTMLElement;
  const [, film, light, wall, splashes] = svg.children;
  const [rim, glint, glow] = light.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /** How far each point is pushed out of place, and how fast it moves. */
  const push = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  /** The size of the bubble: it starts round, and then stretches to the full width. */
  const grow = { value: 1, velocity: 0 };
  const widen = { value: 1, velocity: 0 };
  const bump = { value: 0, velocity: 0 };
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

  let options = { pop: true, speed: 1 };
  let width = 0;
  let height = 0;
  let corner = 0;
  let shape: ReturnType<typeof outline> = [];
  let pressed = false;
  /** Where the hole started and how long ago, while there is no whole bubble. */
  let burst: (Point & { age: number; reach: number }) | null = null;
  let cursor: (Point & { time: number }) | null = null;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function measure() {
    width = button.offsetWidth;
    height = button.offsetHeight;
    corner = parseFloat(getComputedStyle(button).borderTopLeftRadius) || 0;
  }

  function reshape() {
    const short = Math.min(width, height) - 2;
    const size = Math.max(0, grow.value) * short;
    const wide = Math.max(0, widen.value);
    shape = outline(
      size + wide * (width - 2 - short),
      size + wide * (height - 2 - short),
      corner * Math.max(0, grow.value),
    );
  }

  /** The wall with its dents, `inset` pixels inside the real one. */
  function getWall(inset = 0) {
    // Dents get harder to deepen, so that the walls never cross.
    const limit = Math.min(width, height) * 0.26 * Math.max(grow.value, 0.01);
    return shape.map(({ x, y, nx, ny }, index) => {
      const out = limit * Math.tanh(push[index] / limit) - inset;
      return { x: x + nx * out, y: y + ny * out };
    });
  }

  function settle() {
    moving = false;
    last = pending = 0;
    burst = null;
    push.fill(0);
    velocity.fill(0);
    Object.assign(grow, { value: 1, velocity: 0 });
    Object.assign(widen, { value: 1, velocity: 0 });
    Object.assign(bump, { value: 0, velocity: 0 });
    drops.forEach((drop) => (drop.age = drop.life));
    measure();
    reshape();
    draw();
  }

  /** Tears a hole at this place. The drops fly off as the edge of the hole passes. */
  function tear(from: Point) {
    const edge = getWall();
    const reach = Math.max(
      1,
      ...edge.map(({ x, y }) => Math.hypot(x - from.x, y - from.y)),
    );
    burst = { ...from, age: 0, reach };
    const small = Math.min(width, height);
    drops.forEach((drop, index) => {
      const at = Math.floor(((index + Math.random()) / DROPS) * POINTS) % POINTS;
      const { nx, ny } = shape[at];
      const { x, y } = edge[at];
      const throwing = small * (3 + 5 * Math.random());
      const turn = 0.9 * (Math.random() - 0.5);
      Object.assign(drop, {
        x,
        y,
        vx: (nx * Math.cos(turn) - ny * Math.sin(turn)) * throwing,
        vy: (ny * Math.cos(turn) + nx * Math.sin(turn)) * throwing,
        size: small * (0.03 + 0.065 * Math.random()),
        life: 0.28 + 0.24 * Math.random(),
        // Below 0 it waits for the hole.
        age: (-BURST * Math.hypot(x - from.x, y - from.y)) / reach,
      });
    });
    bump.velocity += 2.6;
  }

  /** Lets the pieces go and starts a new bubble from nothing. */
  function blow() {
    burst = null;
    push.fill(0);
    velocity.fill(0);
    Object.assign(grow, { value: 0, velocity: 0 });
    Object.assign(widen, { value: 0, velocity: 0 });
    // An uneven breath, so that the new bubble arrives wobbling.
    const tilt = Math.random() * 2 * Math.PI;
    for (let index = 0; index < POINTS; index++) {
      const angle = (index / POINTS) * 2 * Math.PI;
      velocity[index] =
        110 * Math.sin(2 * angle + tilt) + 70 * Math.sin(3 * angle - tilt);
    }
  }

  function simulate(dt: number) {
    if (burst) {
      burst.age += dt;
      if (burst.age >= PAUSE) blow();
    } else {
      stepSpring(grow, 1, 27, 0.42, dt);
      stepSpring(widen, 1, 21, 0.5, dt);
      stepWall(dt);
    }
    stepSpring(bump, pressed ? -0.06 : 0, 34, 0.3, dt);
    for (const drop of drops) {
      if (drop.age >= drop.life) continue;
      drop.age += dt;
      if (drop.age < 0) continue;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vx *= 1 - 5 * dt;
      drop.vy = drop.vy * (1 - 5 * dt) + 420 * dt;
    }
  }

  function stepSpring(
    part: { value: number; velocity: number },
    target: number,
    frequency: number,
    damping: number,
    dt: number,
  ) {
    part.velocity +=
      (frequency * frequency * (target - part.value) -
        2 * damping * frequency * part.velocity) *
      dt;
    part.value += part.velocity * dt;
  }

  function stepWall(dt: number) {
    let total = 0;
    for (let index = 0; index < POINTS; index++) {
      const before = (index || POINTS) - 1;
      const after = (index + 1) % POINTS;
      // A press squeezes the top and bottom together and the ends apart.
      const { nx, ny } = shape[index];
      const target = pressed ? height * (0.12 * nx * nx - 0.11 * ny * ny) : 0;
      force[index] =
        22000 * (push[before] + push[after] - 2 * push[index]) +
        90 * (velocity[before] + velocity[after] - 2 * velocity[index]) +
        560 * (target - push[index]) -
        6.5 * velocity[index];
      total += force[index];
    }
    // The air stays inside: what goes in here comes out there. Half of the mean
    // stays, so that the bubble always gets back to its own size.
    const mean = total / POINTS / 2;
    for (let index = 0; index < POINTS; index++) {
      velocity[index] += (force[index] - mean) * dt;
      push[index] += velocity[index] * dt;
    }
  }

  function draw() {
    const edge = getWall();
    const whole = !burst;
    light.setAttribute("visibility", whole ? "visible" : "hidden");

    if (burst) {
      const torn = burst.age / BURST;
      const { x, y, reach } = burst;
      film.setAttribute("opacity", `${Math.max(0, 1 - torn * 1.4)}`);
      // What is left of the wall, in one or more pieces.
      const pieces: Point[][] = [[]];
      const first = edge.findIndex(
        (point) => Math.hypot(point.x - x, point.y - y) < torn * reach,
      );
      edge.forEach((_, index) => {
        const point = edge[(index + Math.max(first, 0)) % POINTS];
        if (Math.hypot(point.x - x, point.y - y) < torn * reach) {
          pieces.push([]);
        } else {
          pieces[pieces.length - 1].push(point);
        }
      });
      wall.setAttribute(
        "d",
        first < 0
          ? curve(edge, true)
          : pieces.map((piece) => curve(piece, false)).join(""),
      );
    } else {
      const line = curve(edge, true);
      film.setAttribute("opacity", "1");
      film.setAttribute("d", line);
      wall.setAttribute("d", line);
      const thin = Math.min(width, height) * Math.max(0, grow.value);
      rim.setAttribute("d", curve(getWall(Math.min(2.4, thin / 2)), true));
      const inside = getWall(Math.min(thin * 0.17, 10));
      glint.setAttribute("d", curve(findArc(inside, 3.45, 4.25), false));
      glow.setAttribute("d", curve(findArc(inside, 0.45, 0.95), false));
      light.setAttribute("opacity", `${Math.min(1, Math.max(0, grow.value * 2 - 0.6))}`);
    }

    let swayX = 0;
    let swayY = 0;
    shape.forEach(({ nx, ny }, index) => {
      swayX += (nx * push[index]) / POINTS;
      swayY += (ny * push[index]) / POINTS;
    });
    label.style.transform = moving
      ? `translate(${(swayX * 1.6).toFixed(2)}px, ${(swayY * 1.6).toFixed(2)}px) scale(${(1 + bump.value).toFixed(4)})`
      : "";

    for (const { node, x, y, size, age, life } of drops) {
      const left = age < 0 || age >= life ? 0 : 1 - (age / life) ** 3;
      node.setAttribute("visibility", left ? "visible" : "hidden");
      if (!left) continue;
      node.setAttribute("r", (size * left).toFixed(2));
      node.setAttribute("cx", (x + width / 2).toFixed(2));
      node.setAttribute("cy", (y + height / 2).toFixed(2));
    }
    for (const node of [film, light, wall]) {
      node.setAttribute("transform", `translate(${width / 2} ${height / 2})`);
    }
  }

  /** The points whose wall faces between these two angles, for the bright spots. */
  function findArc(points: Point[], from: number, to: number) {
    const found = points.flatMap((point, index) => {
      const { nx, ny } = shape[index];
      const angle = (Math.atan2(ny, nx) + 2 * Math.PI) % (2 * Math.PI);
      return angle >= from && angle <= to ? [{ point, angle }] : [];
    });
    return found.sort((a, b) => a.angle - b.angle).map(({ point }) => point);
  }

  function isResting() {
    return (
      !burst &&
      !pressed &&
      [grow, widen].every(
        (part) =>
          Math.abs(part.value - 1) < 0.002 && Math.abs(part.velocity) < 0.03,
      ) &&
      Math.abs(bump.value) < 0.002 &&
      Math.abs(bump.velocity) < 0.03 &&
      push.every((value) => Math.abs(value) < 0.05) &&
      velocity.every((value) => Math.abs(value) < 1.5) &&
      drops.every((drop) => drop.age >= drop.life)
    );
  }

  function tick(now: number) {
    frame = 0;
    if (reducedMotion.matches) return settle();
    measure();
    pending +=
      (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) {
      if (!burst) reshape();
      simulate(STEP);
    }
    if (isResting()) return settle();
    if (!burst) reshape();
    draw();
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (reducedMotion.matches) return;
    moving = true;
    frame ||= requestAnimationFrame(tick);
  }

  function locate(event: MouseEvent): Point {
    const box = button.getBoundingClientRect();
    return {
      x: event.clientX - box.left - box.width / 2,
      y: event.clientY - box.top - box.height / 2,
    };
  }

  /** The cursor drags the wall along: in as it enters, and out as it leaves. */
  function follow(event: PointerEvent) {
    if (event.pointerType === "touch" || button.disabled) return;
    const from = cursor;
    const to = { ...locate(event), time: event.timeStamp };
    cursor = to;
    if (!from || burst || reducedMotion.matches) return;
    const margin = REACH + 4;
    if (
      Math.min(Math.abs(to.x), Math.abs(from.x)) > width / 2 + margin ||
      Math.min(Math.abs(to.y), Math.abs(from.y)) > height / 2 + margin
    ) {
      return;
    }
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return;
    const seconds = Math.max(to.time - from.time, 4) / 1000;
    // A faster cursor pushes harder, up to a limit.
    const strength = (560 * Math.tanh(distance / seconds / 900)) / distance;
    let touched = false;
    getWall().forEach((point, index) => {
      // The nearest place on the way from the last position to this one.
      const along =
        ((point.x - from.x) * dx + (point.y - from.y) * dy) / distance ** 2;
      const at = Math.min(1, Math.max(0, along));
      const gap = Math.hypot(
        from.x + dx * at - point.x,
        from.y + dy * at - point.y,
      );
      const near = 1 - gap / REACH;
      if (near <= 0) return;
      const { nx, ny } = shape[index];
      const wanted = strength * (dx * nx + dy * ny) * near;
      velocity[index] += (wanted - velocity[index]) * near * 0.7;
      touched = true;
    });
    if (!touched) return;
    // The air that is pushed away here bulges out everywhere else.
    const mean = velocity.reduce((sum, value) => sum + value, 0) / POINTS;
    velocity.forEach((value, index) => (velocity[index] = value - mean));
    start();
  }

  function press() {
    if (button.disabled) return;
    pressed = true;
    start();
  }

  function release() {
    pressed = false;
  }

  function pressKey(event: KeyboardEvent) {
    if (event.key === " " && !event.repeat) press();
  }

  function click(event: MouseEvent) {
    pressed = false;
    if (reducedMotion.matches) return;
    if (!options.pop) {
      for (let index = 0; index < POINTS; index++) {
        const { nx, ny } = shape[index];
        velocity[index] += height * 6 * (ny * ny - nx * nx);
      }
      bump.velocity += 2.6;
    } else if (!burst) {
      // A click from the keyboard has no position, so it pops from the middle.
      tear(event.detail ? locate(event) : { x: 0, y: 0 });
    }
    start();
  }

  function refresh() {
    if (!moving) settle();
  }

  const resize = new ResizeObserver(refresh);
  resize.observe(button, { box: "border-box" });
  window.addEventListener("resize", refresh);
  window.addEventListener("pointermove", follow, { passive: true });
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  button.addEventListener("pointerdown", press);
  button.addEventListener("keydown", pressKey);
  button.addEventListener("keyup", release);
  button.addEventListener("blur", release);
  button.addEventListener("click", click);
  settle();
  button.dataset.drawn = "";

  return {
    refresh,
    set({ pop, speed }: typeof options) {
      options = { pop, speed: Math.max(speed, 0.05) };
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("resize", refresh);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      button.removeEventListener("pointerdown", press);
      button.removeEventListener("keydown", pressKey);
      button.removeEventListener("keyup", release);
      button.removeEventListener("blur", release);
      button.removeEventListener("click", click);
      delete button.dataset.drawn;
    },
  };
}
