"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type JellySwitchProps = Omit<
  ComponentProps<"input">,
  "type" | "role" | "size" | "color"
> & {
  /** Called with the new state when someone turns the switch on or off. */
  onCheckedChange?: (checked: boolean) => void;
  size?: "md" | "lg";
  /** Any CSS color for the jelly when the switch is on. */
  color?: string;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots on the jelly. */
  shine?: boolean;
};

/**
 * The children are the label. Without them, pass an aria-label. `className` and
 * `style` go to the label; other props go to the checkbox input.
 */
export function JellySwitch({
  onCheckedChange,
  size = "md",
  color = "oklch(0.6 0.118 185)",
  speed = 1,
  shine = true,
  className,
  style,
  children,
  onChange,
  ...props
}: JellySwitchProps) {
  const root = useRef<HTMLLabelElement>(null);
  const jelly = useRef<Jelly>(null);

  useLayoutEffect(() => {
    const instance = createJelly(root.current!);
    jelly.current = instance;
    return () => instance.destroy();
  }, []);

  // The state may have changed with any render.
  useEffect(() => {
    jelly.current?.setSpeed(speed);
    jelly.current?.update();
  });

  return (
    <label
      ref={root}
      className={join(
        "inline-flex min-h-11 cursor-pointer touch-manipulation items-center text-zinc-900 select-none has-disabled:cursor-not-allowed has-disabled:text-zinc-500",
        size === "lg" ? "gap-4 text-lg" : "gap-3 text-base",
        // The ink draws the lines. It is the jelly color, darkened when needed
        // so that a pale jelly still has 3:1 contrast on white (WCAG 1.4.11).
        "[--jelly-ink:var(--jelly)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-ink:oklch(from_var(--jelly)_min(l,0.6)_min(c,0.2)_h/1)]",
        "forced-colors:[--jelly:Highlight]! forced-colors:[--jelly-ink:Highlight]!",
        className,
      )}
      style={{ "--jelly": color, ...style } as CSSProperties}
    >
      <span className="grid shrink-0">
        <input
          {...props}
          type="checkbox"
          role="switch"
          onChange={(event) => {
            onChange?.(event);
            onCheckedChange?.(event.target.checked);
          }}
          className={join(
            "peer/switch col-start-1 row-start-1 m-0 cursor-[inherit] appearance-none rounded-full",
            "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--jelly-ink)",
            size === "lg" ? "h-11 w-20" : "h-7 w-13",
          )}
        />
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={join(
            "pointer-events-none col-start-1 row-start-1 overflow-visible rtl:-scale-x-100",
            size === "lg" ? "h-11 w-20" : "h-7 w-13",
            "[--fill:var(--color-zinc-300)] [--ink:var(--color-zinc-500)] [--track:white] peer-[:enabled:hover:not(:checked)]/switch:[--ink:var(--color-zinc-800)]",
            "peer-checked/switch:[--fill:var(--jelly)] peer-checked/switch:[--ink:var(--jelly-ink)] peer-checked/switch:[--track:color-mix(in_oklab,var(--jelly)_20%,white)]",
            "peer-disabled/switch:opacity-45",
            "forced-colors:[--fill:Canvas]! forced-colors:[--ink:CanvasText]! forced-colors:[--track:Canvas]! forced-colors:peer-checked/switch:[--fill:Highlight]! forced-colors:peer-checked/switch:[--ink:Highlight]! forced-colors:peer-disabled/switch:[--ink:GrayText]! forced-colors:peer-disabled/switch:opacity-100",
            // Where the jelly sits until the script moves it.
            "[--at:0px] peer-checked/switch:[--at:24px]",
          )}
        >
          <g>
            <path
              d={TRACK}
              fill="var(--track)"
              stroke="var(--ink)"
              strokeWidth={size === "lg" ? 1.2 : 1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-[fill,stroke] duration-150"
            />
          </g>
          <g style={{ transform: "translateX(var(--at))" }}>
            <g transform={`matrix(${RADIUS} 0 0 ${RADIUS} ${OFF} ${MIDDLE})`}>
              <path
                d={blobPath(0, 0)}
                fill="var(--fill)"
                stroke="var(--ink)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                className="transition-[fill,stroke] duration-150"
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
          </g>
          <g
            fill="var(--fill)"
            className="transition-[fill] duration-150 forced-colors:hidden"
          >
            {Array.from({ length: DROPS }, (_, index) => (
              <circle key={index} visibility="hidden" />
            ))}
          </g>
        </svg>
      </span>
      {children != null && (
        <span className="min-w-0 wrap-anywhere">{children}</span>
      )}
    </label>
  );
}

// The switch is drawn on a grid of this size, whatever its size on the page.
const WIDTH = 52;
const HEIGHT = 28;
const MIDDLE = HEIGHT / 2;
const RADIUS = 9;
/** The middle of the jelly when the switch is off and on. */
const OFF = 14;
const ON = WIDTH - OFF;

const STEP = 1 / 480;
const DROPS = 9;

/**
 * The track, drawn with one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet.
 */
const TRACK = (() => {
  const radius = 13;
  const flat = ON - OFF;
  const bend = Math.PI * radius;
  const length = 2 * (flat + bend);
  const points = Array.from({ length: 90 }, (_, index) => {
    const drawn = (index / 89) * (length + 11);
    // It starts at the lower right, where the ends pass each other.
    const at = (drawn + flat + 0.62 * bend) % length;
    const half = at < flat + bend ? 0 : 1;
    const rest = at - half * (flat + bend);
    // Along the straight side, and then around the end.
    const angle =
      -Math.PI / 2 + half * Math.PI + Math.max(0, rest - flat) / radius;
    const along = Math.min(rest, flat);
    const x = half ? ON - along : OFF + along;
    const r =
      radius +
      0.35 * Math.sin(drawn / 13 + 2) +
      0.2 * Math.sin(drawn / 6) +
      2.6 * (index / 89 - 0.5);
    return `${(x + r * Math.cos(angle)).toFixed(2)} ${(MIDDLE + r * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join("L")}`;
})();

/** The jelly's skin on a unit circle: pointed at one end, with ripples. */
function blobPath(tail: number, ripple: number) {
  const points = Array.from({ length: 40 }, (_, index) => {
    const angle = (index / 40) * 2 * Math.PI;
    const r = 1 + tail * Math.cos(3 * angle) + ripple * Math.cos(4 * angle);
    return `${(r * Math.cos(angle)).toFixed(3)} ${(r * Math.sin(angle)).toFixed(3)}`;
  });
  return `M${points.join("L")}Z`;
}

/** A damped spring. */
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
    snap() {
      this.value = this.velocity = this.target = 0;
    },
    resting(tolerance: number) {
      return (
        Math.abs(this.target - this.value) < tolerance &&
        Math.abs(this.velocity) < tolerance * frequency
      );
    },
  };
}

type Jelly = ReturnType<typeof createJelly>;

/**
 * Throws the jelly from one end of the track to the other. It speeds up all the
 * way and hits the end at full speed. The impact flattens it, splashes, and
 * knocks the whole track along, and then soft springs wobble everything back.
 */
function createJelly(root: HTMLElement) {
  const input = root.querySelector("input")!;
  const svg = input.nextElementSibling as SVGSVGElement;
  const [track, place, splashes] = svg.children as unknown as SVGGElement[];
  const blob = place.firstElementChild!;
  const [skin, spots] = blob.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const x = { value: OFF, velocity: 0 };
  /** Above 0 the jelly is long and thin, and below 0 it is flat against the end. */
  const stretch = spring(44, 0.15);
  const tail = spring(60, 0.12);
  const ripple = spring(72, 0.1);
  const slosh = spring(38, 0.2);
  /** How far the track is knocked along, and how much longer it gets. */
  const knock = spring(34, 0.22);
  const bulge = spring(42, 0.18);
  const parts = [stretch, tail, ripple, slosh, knock, bulge];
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

  let checked = input.checked;
  let pressed = false;
  let speed = 1;
  /** Seconds until the jelly lands. */
  let flight = 0;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  const goal = () => (checked ? ON : OFF);

  function settle() {
    moving = false;
    last = pending = flight = 0;
    x.value = goal();
    x.velocity = 0;
    parts.forEach((part) => part.snap());
    drops.forEach((drop) => (drop.age = drop.life));
    draw();
  }

  function land() {
    const way = Math.sign(x.velocity) || 1;
    const force = Math.tanh(Math.abs(x.velocity) / 260);
    flight = 0;
    x.value = goal();
    x.velocity = 0;
    stretch.velocity -= 30 * force;
    ripple.velocity += 7 * force;
    slosh.velocity += 9 * force * way;
    knock.velocity += 150 * force * way;
    bulge.velocity += 3.4 * force;
    drops.forEach((drop, index) => {
      const side = index % 2 ? 1 : -1;
      const angle = side * (0.35 + 1.5 * Math.random());
      const push = RADIUS * (13 + 15 * Math.random()) * force;
      Object.assign(drop, {
        x: x.value + way * Math.cos(angle) * RADIUS,
        y: MIDDLE + Math.sin(angle) * RADIUS,
        vx: way * Math.cos(angle) * push,
        vy: Math.sin(angle) * push,
        size: RADIUS * (0.14 + 0.17 * Math.random()),
        life: 0.24 + 0.18 * Math.random(),
        age: 0,
      });
    });
  }

  function simulate(dt: number) {
    if (flight > dt) {
      // The steady push that covers the distance in exactly the time left.
      const push = (2 * (goal() - x.value - x.velocity * flight)) / flight ** 2;
      x.value += x.velocity * dt + (push * dt * dt) / 2;
      x.velocity += push * dt;
      flight -= dt;
      // The jelly drags the track behind it.
      knock.velocity -= x.velocity * 2 * dt;
    } else if (flight) {
      land();
    }
    const pull = Math.tanh(x.velocity / 240);
    stretch.target = pressed ? -0.2 : 0.55 * Math.abs(pull);
    tail.target = -0.07 * pull;
    ripple.target = 0.04 * Math.abs(pull);
    slosh.target = -0.18 * pull;
    parts.forEach((part) => part.step(dt));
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
    // Longer one way is thinner the other, so the amount of jelly stays the same.
    // It gets no taller than the track.
    const long = Math.max(Math.exp(stretch.value), RADIUS / 12.4);
    const grow = Math.exp(bulge.value);
    // Pressed flat against the end, the jelly stays inside the track.
    const lean = (checked ? 1 : -1) * RADIUS * Math.max(0, 1 - long) * 0.8;
    const at = x.value + knock.value + (flight ? 0 : lean);
    place.style.transform = "none";
    blob.setAttribute(
      "transform",
      `matrix(${RADIUS * long} 0 0 ${RADIUS / long} ${at} ${MIDDLE})`,
    );
    skin.setAttribute("d", blobPath(tail.value, ripple.value));
    spots.setAttribute("transform", `translate(${slosh.value} 0)`);
    track.setAttribute(
      "transform",
      `matrix(${grow} 0 0 ${1 / grow} ${WIDTH / 2 + knock.value - (WIDTH / 2) * grow} ${MIDDLE - MIDDLE / grow})`,
    );
    for (const { node, x, y, size, age, life } of drops) {
      const left = Math.max(0, 1 - age / life);
      node.setAttribute("visibility", left ? "visible" : "hidden");
      if (!left) continue;
      node.setAttribute("r", (size * Math.sqrt(left)).toFixed(2));
      node.setAttribute("cx", x.toFixed(2));
      node.setAttribute("cy", y.toFixed(2));
    }
  }

  function tick(now: number) {
    frame = 0;
    const flipped = input.checked !== checked;
    checked = input.checked;
    if (reducedMotion.matches) {
      settle();
      if (flipped) place.animate([{ opacity: 0 }, {}], 150);
      return;
    }
    if (flipped) {
      flight = 0.09 + 0.1 * (Math.abs(goal() - x.value) / (ON - OFF));
      moving = true;
    }
    if (!moving) return settle();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      !flight &&
      !pressed &&
      [stretch, tail, ripple, slosh, bulge].every((part) =>
        part.resting(0.004),
      ) &&
      knock.resting(0.05) &&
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

  /** The jelly squats before it jumps. */
  function press() {
    if (input.disabled || reducedMotion.matches) return;
    pressed = moving = true;
    update();
  }

  function release() {
    pressed = false;
  }

  function pressKey(event: KeyboardEvent) {
    if (event.key === " " && !event.repeat) press();
  }

  root.addEventListener("pointerdown", press);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  input.addEventListener("keydown", pressKey);
  input.addEventListener("keyup", release);
  input.addEventListener("blur", release);
  input.addEventListener("change", update);
  // A form reset changes the state without a change event.
  document.addEventListener("reset", update);
  settle();

  return {
    /** Follows the checkbox on the next frame. */
    update,
    setSpeed(next: number) {
      speed = Math.max(next, 0.05);
    },
    destroy() {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      input.removeEventListener("keydown", pressKey);
      input.removeEventListener("keyup", release);
      input.removeEventListener("blur", release);
      input.removeEventListener("change", update);
      document.removeEventListener("reset", update);
      place.style.transform = "translateX(var(--at))";
      blob.setAttribute(
        "transform",
        `matrix(${RADIUS} 0 0 ${RADIUS} ${OFF} ${MIDDLE})`,
      );
    },
  };
}
