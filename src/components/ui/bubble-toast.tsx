"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type BubbleToastOptions = {
  /** A second line with more about it. */
  description?: ReactNode;
  /** A button in the bubble. A click on it also pops the bubble. */
  action?: { label: ReactNode; onClick: () => void };
  /** Milliseconds until it pops by itself. 0 keeps it until someone closes it. */
  duration?: number;
  /** Any CSS color for this bubble. */
  color?: string;
  /** Screen readers say it at once, and stop what they were reading. For errors. */
  urgent?: boolean;
};

type Toast = BubbleToastOptions & { id: string; message: ReactNode; open: boolean };

const none: Toast[] = [];
const listeners = new Set<() => void>();
let toasts = none;
let count = 0;

function setToasts(next: Toast[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function remove(id: string) {
  setToasts(toasts.filter((toast) => toast.id !== id));
}

/**
 * Blows a new bubble, from anywhere in the app that runs in the browser. The
 * page needs one BubbleToaster. Returns an id for `bubbleToast.pop`.
 */
export function bubbleToast(message: ReactNode, options: BubbleToastOptions = {}) {
  const id = `${++count}`;
  setToasts([...toasts, { ...options, id, message, open: true }]);
  return id;
}

/** Pops one bubble, or all of them. */
bubbleToast.pop = (id?: string) => {
  setToasts(
    toasts.map((toast) =>
      id === undefined || toast.id === id ? { ...toast, open: false } : toast,
    ),
  );
};

export type BubbleToasterProps = Omit<
  ComponentProps<"section">,
  "color" | "children" | "ref"
> & {
  position?:
    | "top-left"
    | "top"
    | "top-right"
    | "bottom-left"
    | "bottom"
    | "bottom-right";
  /** Milliseconds until a bubble pops by itself. 0 keeps it until someone closes it. */
  duration?: number;
  /** One more bubble than this pops the oldest. */
  limit?: number;
  /** The name of the close buttons, for screen readers. */
  closeLabel?: string;
  /** Any CSS color for the bubbles. */
  color?: string;
  /** How far a passing cursor pushes the text, in pixels. 0 keeps it still. */
  push?: number;
  /** How far a passing cursor bends the wall, in pixels. 0 keeps it still. */
  wobble?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots. */
  shine?: boolean;
};

/** The place on the screen where the bubbles go. Put one in the layout of the app. */
export function BubbleToaster({
  position = "bottom-right",
  duration = 6000,
  limit = 4,
  closeLabel = "Close",
  color = "oklch(0.62 0.16 255)",
  push = 12,
  wobble = 14,
  speed = 1,
  shine = true,
  className,
  style,
  ...props
}: BubbleToasterProps) {
  const all = useSyncExternalStore(subscribe, () => toasts, () => none);
  const region = useRef<HTMLElement>(null);
  const polite = useRef<HTMLDivElement>(null);
  const urgent = useRef<HTMLDivElement>(null);
  /** What had the focus before it went to a bubble. */
  const before = useRef<HTMLElement>(null);
  const stack = useRef<Stack>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const newest = all.at(-1)?.id;
  const extra = all.filter(({ open }) => open).slice(0, -Math.max(1, limit))[0]?.id;

  useLayoutEffect(() => {
    const instance = createStack(region.current!);
    stack.current = instance;
    return () => instance.destroy();
  }, []);

  // A popover is above everything that opened before it. Showing it again for
  // each new bubble keeps it above what opened in the meantime.
  useLayoutEffect(() => {
    const node = region.current!;
    if (node.contains(document.activeElement)) return;
    if (node.matches(":popover-open")) node.hidePopover();
    if (newest) node.showPopover();
  }, [newest]);

  // The other bubbles float to their new places.
  useLayoutEffect(() => stack.current?.update());

  useEffect(() => {
    if (extra) bubbleToast.pop(extra);
  }, [extra]);

  return (
    <>
      <section
        aria-label="Notifications"
        {...props}
        ref={region}
        popover="manual"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => {
          const from = event.relatedTarget as HTMLElement | null;
          if (from && !event.currentTarget.contains(from)) before.current = from;
          setFocused(event.target.matches(":focus-visible"));
        }}
        onBlur={() => setFocused(false)}
        className={join(
          "pointer-events-none fixed inset-auto m-0 w-max max-w-screen overflow-visible border-0 bg-transparent p-4 text-zinc-900 sm:p-6",
          position.startsWith("top") ? "top-0" : "bottom-0",
          position.endsWith("left")
            ? "left-0"
            : position.endsWith("right")
              ? "right-0"
              : "left-1/2 -ml-[50vw] w-screen",
          className,
        )}
        style={style}
      >
        <ol
          className={join(
            "flex flex-col gap-3",
            position.endsWith("left")
              ? "items-start"
              : position.endsWith("right")
                ? "items-end"
                : "items-center",
          )}
        >
          {all.map((toast) => (
            <Bubble
              key={toast.id}
              toast={{ color, ...toast }}
              // A button needs time to reach, so that bubble waits for a click.
              duration={toast.duration ?? (toast.action ? 0 : duration)}
              paused={hovered || focused}
              closeLabel={closeLabel}
              options={{ push, wobble, speed }}
              shine={shine}
              announcer={toast.urgent ? urgent : polite}
              before={before}
            />
          ))}
        </ol>
      </section>
      {/* Screen readers read new text here. These are always in the page, because
          a live region that arrives together with its text is often not read. */}
      <div ref={polite} role="status" className="sr-only" />
      <div ref={urgent} role="alert" className="sr-only" />
    </>
  );
}

function Bubble({
  toast: { id, message, description, action, color, open },
  duration,
  paused,
  closeLabel,
  options,
  shine,
  announcer,
  before,
}: {
  toast: Toast;
  duration: number;
  paused: boolean;
  closeLabel: string;
  options: Options;
  shine: boolean;
  announcer: RefObject<HTMLDivElement | null>;
  before: RefObject<HTMLElement | null>;
}) {
  const item = useRef<HTMLLIElement>(null);
  const bubble = useRef<BubbleMotion>(null);
  /** Milliseconds that are left, while the clock stands still. */
  const left = useRef(duration);
  const hasDescription = description != null && description !== "";

  useLayoutEffect(() => {
    const instance = createBubble(item.current!, () => remove(id));
    bubble.current = instance;
    return () => instance.destroy();
  }, [id]);

  useLayoutEffect(() => bubble.current?.set(options));

  useLayoutEffect(() => {
    if (open) return;
    const node = item.current!;
    // The focus goes to another bubble, or back to where it came from.
    if (node.contains(document.activeElement)) {
      const others = Array.from(
        node.parentElement!.querySelectorAll<HTMLElement>("[data-open]"),
      );
      const next =
        others.find(
          (other) =>
            node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING,
        ) ?? others.at(-1);
      const target = next?.querySelector<HTMLElement>("[data-close]") ?? before.current;
      target?.focus({ preventScroll: true });
    }
    bubble.current?.pop();
  }, [open, before]);

  useEffect(() => {
    left.current = duration;
  }, [duration]);

  // The clock stands still while someone reads or uses the bubbles.
  useEffect(() => {
    if (!open || !duration || paused) return;
    let start = 0;
    let timer = 0;
    function stop() {
      if (start) left.current -= Date.now() - start;
      start = 0;
      clearTimeout(timer);
    }
    function run() {
      stop();
      if (document.hidden) return;
      start = Date.now();
      timer = window.setTimeout(() => bubbleToast.pop(id), Math.max(left.current, 800));
    }
    run();
    document.addEventListener("visibilitychange", run);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", run);
    };
  }, [id, open, duration, paused]);

  useEffect(() => {
    const words = Array.from(
      item.current!.querySelectorAll("[data-words]"),
      (node) => node.textContent,
    );
    const line = document.createElement("p");
    // A moment later, or some screen readers miss it.
    const timer = setTimeout(() => {
      line.textContent = words.join(". ");
      announcer.current?.append(line);
      setTimeout(() => line.remove(), 5000);
    }, 100);
    return () => clearTimeout(timer);
  }, [announcer]);

  return (
    <li
      ref={item}
      data-open={open || undefined}
      inert={!open}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        bubbleToast.pop(id);
      }}
      className={join(
        "pointer-events-auto relative w-fit max-w-[min(24rem,calc(100vw-2rem))] min-w-56 rounded-[1.75rem] border border-transparent inert:pointer-events-none",
        // The ink draws the line. It is the bubble color, darkened when needed
        // so that a pale bubble still has 3:1 contrast on white (WCAG 1.4.11).
        // The tint is lightened when needed, so that the text stays readable.
        "[--bubble-ink:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-ink:oklch(from_var(--bubble)_min(l,0.6)_min(c,0.2)_h/1)]",
        "[--bubble-tint:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-tint:oklch(from_var(--bubble)_max(l,0.55)_c_h/1)]",
        "[--bubble-film:color-mix(in_oklab,var(--bubble-tint)_22%,white)]",
        "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
      )}
      style={{ "--bubble": color } as CSSProperties}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
      >
        <path fill="var(--bubble-film)" />
        <path
          fill="none"
          stroke="var(--bubble-ink)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g
          fill="none"
          stroke="white"
          strokeLinecap="round"
          className={shine ? undefined : "hidden"}
        >
          <path strokeWidth="4" />
          <path strokeWidth="3" opacity="0.8" />
        </g>
        <g fill="var(--bubble-film)" stroke="var(--bubble-ink)" strokeWidth="1.4">
          {Array.from({ length: DROPS }, (_, index) => (
            <circle key={index} visibility="hidden" />
          ))}
        </g>
      </svg>
      <div className="relative flex items-center gap-3 py-2 ps-6 pe-2">
        <div className="min-w-0 flex-1 py-1.5 wrap-anywhere">
          <p data-words="" className="leading-6 font-medium">
            {message}
          </p>
          {hasDescription && (
            <p data-words="" className="text-sm leading-5 text-zinc-800">
              {description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center">
          {action && (
            <button
              type="button"
              onClick={() => {
                action.onClick();
                bubbleToast.pop(id);
              }}
              className="min-h-11 cursor-pointer rounded-full px-3 font-medium underline decoration-(--bubble-ink) decoration-2 underline-offset-4 hover:bg-(--bubble-ink)/15 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-zinc-900"
            >
              {action.label}
            </button>
          )}
          <button
            type="button"
            data-close=""
            aria-label={closeLabel}
            onClick={() => bubbleToast.pop(id)}
            className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-(--bubble-ink)/15 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-zinc-900"
          >
            <svg
              aria-hidden="true"
              viewBox="-10 -10 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-4.5"
            >
              <path d="M-6.5-6.2C-2-2.4 2.3 1.8 6.4 6.6M6.3-6.6C2-2 -2 2.2-6.6 6.3" />
            </svg>
          </button>
        </div>
      </div>
    </li>
  );
}

type Stack = ReturnType<typeof createStack>;
type BubbleMotion = ReturnType<typeof createBubble>;
type Options = { push: number; wobble: number; speed: number };
type Point = { x: number; y: number };

const STEP = 1 / 480;
const POINTS = 104;
const DROPS = 22;
/** Seconds for the hole to run across the whole bubble. */
const BURST = 0.08;
/** How far from the wall the cursor still bends it, in pixels. */
const REACH = 32;
/** How far below its place a new bubble starts, in pixels. */
const DEPTH = 150;

const bubbles = new WeakMap<Element, BubbleMotion>();

/** Finds the bubbles that moved in the layout, and lets them float there. */
function createStack(region: HTMLElement) {
  let places = new Map<Element, number>();

  function update(float = true) {
    const { top } = region.getBoundingClientRect();
    const next = new Map<Element, number>();
    for (const item of region.querySelectorAll<HTMLElement>("[data-open]")) {
      const place = top + item.offsetTop;
      const before = places.get(item);
      next.set(item, place);
      if (float && before !== undefined && Math.abs(before - place) > 0.5) {
        bubbles.get(item)?.shift(before - place);
      }
    }
    places = next;
  }

  const refresh = () => update(false);
  window.addEventListener("resize", refresh);

  return {
    update: () => update(),
    destroy() {
      window.removeEventListener("resize", refresh);
    },
  };
}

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

/** A smooth line through the middles of the points. */
function curve(points: Point[], closed: boolean) {
  if (points.length < 3) return "";
  const write = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;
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

/** A damped spring that goes to 1. */
function createSpring(frequency: number, damping: number) {
  return {
    value: 1,
    velocity: 0,
    step(dt: number) {
      this.velocity +=
        (frequency * frequency * (1 - this.value) -
          2 * damping * frequency * this.velocity) *
        dt;
      this.value += this.velocity * dt;
    },
    set(value: number) {
      this.value = value;
      this.velocity = 0;
    },
    resting() {
      return Math.abs(this.value - 1) < 0.001 && Math.abs(this.velocity) < 0.02;
    },
  };
}


/**
 * A soap bubble that floats up from below, sways, and wobbles into shape around
 * its text. It bumps into the bubbles above it. When it closes, a hole runs
 * across it from the place of the click and it bursts into drops.
 */
function createBubble(item: HTMLElement, done: () => void) {
  const [svg, content] = item.children as unknown as [SVGSVGElement, HTMLElement];
  const [film, wall, light, splashes] = svg.children;
  const [glint, glow] = light.children;
  const words = content.firstElementChild as HTMLElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /** How far each point of the wall is pushed out of place, and how fast it moves. */
  const push = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  const grow = createSpring(13, 0.5);
  const widen = createSpring(11.5, 0.55);
  /** How far the bubble, and the text in it, are from their places. */
  const away = { x: 0, y: 0, vx: 0, vy: 0 };
  const text = { x: 0, y: 0, vx: 0, vy: 0, toX: 0, toY: 0 };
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

  let options: Options = { push: 0, wobble: 0, speed: 1 };
  let width = 0;
  let height = 0;
  let corner = 0;
  let shape: ReturnType<typeof outline> = [];
  /** The wall and the hole, while the bubble bursts. */
  let burst: { edge: Point[]; from: Point; reach: number; age: number } | null = null;
  let gone = false;
  /** The last press, from the top left corner of the bubble. */
  let pressed: Point | null = null;
  let cursor: (Point & { time: number }) | null = null;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function measure() {
    if (!item.offsetWidth) return;
    width = item.offsetWidth;
    height = item.offsetHeight;
    corner = parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0;
  }

  /** The size of the bubble, without its dents. */
  function reshape() {
    const size = Math.max(0, grow.value);
    const wide = Math.max(0, widen.value);
    const short = Math.min(width, height) * size;
    const w = Math.max(1, short * (1 - wide) + width * size * wide);
    const h = Math.max(1, short * (1 - wide) + height * size * wide);
    // It starts as a circle, and gets the corners of the toast as it widens.
    const round = corner + (short / 2) * Math.max(0, 1 - wide);
    shape = outline(w, h, round, POINTS).map((point) => ({
      ...point,
      x: point.x + (width - w) / 2,
      y: point.y + (height - h) / 2,
    }));
  }

  /** The wall with its dents, `inset` pixels inside the real one. */
  function getWall(inset = 0) {
    const limit = 15 * Math.max(0.01, Math.min(1, grow.value));
    return shape.map(({ x, y, nx, ny }, index) => {
      const out = limit * Math.tanh(push[index] / limit) - inset;
      return { x: x + nx * out, y: y + ny * out };
    });
  }

  function settle() {
    moving = false;
    last = pending = 0;
    push.fill(0);
    velocity.fill(0);
    grow.set(1);
    widen.set(1);
    Object.assign(away, { x: 0, y: 0, vx: 0, vy: 0 });
    Object.assign(text, { x: 0, y: 0, vx: 0, vy: 0, toX: 0, toY: 0 });
    drops.forEach((drop) => (drop.age = drop.life));
    measure();
    reshape();
    draw();
  }

  function finish() {
    if (gone) return;
    gone = true;
    moving = false;
    // Not during a render.
    queueMicrotask(done);
  }

  function pop() {
    if (burst || gone) return;
    const box = item.getBoundingClientRect();
    reshape();
    const edge = getWall();
    if (reducedMotion.matches || !box.width) {
      item.style.display = "none";
      return finish();
    }
    // It leaves the layout, so that the others can take its place at once.
    Object.assign(item.style, {
      position: "fixed",
      margin: "0",
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${width}px`,
      height: `${height}px`,
      transform: "",
    });
    content.style.visibility = "hidden";
    light.setAttribute("visibility", "hidden");
    // Without a click it pops from the top.
    const from = pressed ?? { x: width * (0.25 + 0.5 * Math.random()), y: 0 };
    const distance = ({ x, y }: Point) => Math.hypot(x - from.x, y - from.y);
    const reach = Math.max(1, ...edge.map(distance));
    burst = { edge, from, reach, age: 0 };
    drops.forEach((drop, index) => {
      const at = Math.floor(((index + Math.random()) / DROPS) * POINTS) % POINTS;
      const { nx, ny } = shape[at];
      const throwing = 130 + 300 * Math.random();
      const turn = 0.9 * (Math.random() - 0.5);
      Object.assign(drop, {
        x: edge[at].x,
        y: edge[at].y,
        vx: (nx * Math.cos(turn) - ny * Math.sin(turn)) * throwing,
        vy: (ny * Math.cos(turn) + nx * Math.sin(turn)) * throwing,
        size: 2 + 5 * Math.random() ** 2,
        life: 0.28 + 0.26 * Math.random(),
        // Below 0 it waits for the hole.
        age: (-BURST * distance(edge[at])) / reach,
      });
    });
    drawBurst();
    start();
  }

  /** Hits the wall at the point that is nearest to this place. */
  function dent(from: Point, strength: number, spread: number) {
    getWall().forEach((point, index) => {
      const far = Math.hypot(point.x - from.x, point.y - from.y) / spread;
      velocity[index] -= strength * Math.exp(-far * far);
    });
    start();
  }

  function simulate(dt: number) {
    if (burst) {
      burst.age += dt;
      for (const drop of drops) {
        if (drop.age >= drop.life) continue;
        drop.age += dt;
        if (drop.age < 0) continue;
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
        drop.vx *= 1 - 4 * dt;
        drop.vy = drop.vy * (1 - 4 * dt) + 620 * dt;
      }
      return;
    }
    grow.step(dt);
    widen.step(dt);
    // Slow and light: it floats, and goes a little too high before it rests.
    away.vx += (-95 * away.x - 7 * away.vx) * dt;
    away.vy += (-85 * away.y - 12 * away.vy) * dt;
    away.x += away.vx * dt;
    away.y += away.vy * dt;
    text.vx += (260 * (text.toX - text.x) - 11 * text.vx) * dt;
    text.vy += (260 * (text.toY - text.y) - 11 * text.vy) * dt;
    text.x += text.vx * dt;
    text.y += text.vy * dt;
    // The push fades once the cursor stops or moves on.
    text.toX *= 1 - dt / 0.12;
    text.toY *= 1 - dt / 0.12;
    let total = 0;
    for (let index = 0; index < POINTS; index++) {
      const before = (index || POINTS) - 1;
      const after = (index + 1) % POINTS;
      force[index] =
        20000 * (push[before] + push[after] - 2 * push[index]) +
        70 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
        380 * push[index] -
        5.5 * velocity[index];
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
    const d = curve(getWall(), true);
    film.setAttribute("d", d);
    wall.setAttribute("d", d);
    const inside = getWall(Math.min(Math.min(width, height) * grow.value * 0.15, 9));
    const arc = (from: number, to: number) =>
      curve(
        inside.filter((_, index) => {
          const { nx, ny } = shape[index];
          const angle = (Math.atan2(ny, nx) + 2 * Math.PI) % (2 * Math.PI);
          return angle >= from && angle <= to;
        }),
        false,
      );
    glint.setAttribute("d", arc(3.35, 4.35));
    glow.setAttribute("d", arc(0.5, 1.05));
    const shown = Math.min(1, Math.max(0, widen.value * 3 - 1.9));
    content.style.opacity = moving ? shown.toFixed(3) : "";
    content.style.transform = moving
      ? `scale(${(0.5 + 0.5 * Math.max(0, widen.value)).toFixed(4)})`
      : "";
    words.style.transform =
      text.x || text.y
        ? `translate(${text.x.toFixed(2)}px, ${text.y.toFixed(2)}px)`
        : "";
    item.style.transform = moving
      ? `translate(${away.x.toFixed(2)}px, ${away.y.toFixed(2)}px)`
      : "";
  }

  function drawBurst() {
    if (!burst) return;
    const { edge, from, reach, age } = burst;
    const hole = (age / BURST) * reach;
    film.setAttribute("d", curve(edge, true));
    film.setAttribute("opacity", `${Math.max(0, 1 - (age / BURST) * 1.4)}`);
    // What is left of the wall, in one or more pieces.
    const isTorn = ({ x, y }: Point) => Math.hypot(x - from.x, y - from.y) < hole;
    const first = edge.findIndex(isTorn);
    const left: Point[][] = [[]];
    edge.forEach((_, index) => {
      const point = edge[(index + Math.max(first, 0)) % POINTS];
      if (isTorn(point)) left.push([]);
      else left[left.length - 1].push(point);
    });
    wall.setAttribute(
      "d",
      first < 0
        ? curve(edge, true)
        : left.map((piece) => curve(piece, false)).join(""),
    );
    for (const { node, x, y, size, age, life } of drops) {
      const part = age < 0 || age >= life ? 0 : 1 - (age / life) ** 3;
      node.setAttribute("visibility", part ? "visible" : "hidden");
      if (!part) continue;
      node.setAttribute("r", (size * part).toFixed(2));
      node.setAttribute("cx", x.toFixed(2));
      node.setAttribute("cy", y.toFixed(2));
    }
  }

  function isResting() {
    return (
      grow.resting() &&
      widen.resting() &&
      [away.x, away.y, text.x, text.y, text.toX, text.toY].every(
        (value) => Math.abs(value) < 0.1,
      ) &&
      [away.vx, away.vy, text.vx, text.vy].every((value) => Math.abs(value) < 2) &&
      push.every((value) => Math.abs(value) < 0.05) &&
      velocity.every((value) => Math.abs(value) < 1.5)
    );
  }

  function tick(now: number) {
    frame = 0;
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    if (burst) {
      for (; pending >= STEP; pending -= STEP) simulate(STEP);
      const over =
        burst.age > BURST && drops.every((drop) => drop.age >= drop.life);
      if (over || reducedMotion.matches) return finish();
      drawBurst();
    } else {
      if (reducedMotion.matches) return settle();
      measure();
      for (; pending >= STEP; pending -= STEP) simulate(STEP);
      if (isResting()) return settle();
      reshape();
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (gone) return;
    if (!moving) last = 0;
    moving = true;
    frame ||= requestAnimationFrame(tick);
  }

  /** A passing cursor drags the wall and the text along. */
  function follow(event: PointerEvent) {
    // Hold still for touch, and while someone selects text.
    if (event.pointerType === "touch" || event.buttons) {
      cursor = null;
      return;
    }
    const box = item.getBoundingClientRect();
    const from = cursor;
    const to = {
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      time: event.timeStamp,
    };
    cursor = to;
    if (!from || burst || reducedMotion.matches) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return;
    const seconds = Math.max(to.time - from.time, 4) / 1000;
    // A faster cursor pushes harder, up to the limit.
    const strength = Math.tanh(distance / seconds / 900) / distance;
    if (options.push > 0 && to.x > words.offsetLeft - 12 && to.x < words.offsetLeft + words.offsetWidth + 12) {
      text.toX = options.push * strength * dx;
      text.toY = options.push * strength * dy * 0.5;
      start();
    }
    if (options.wobble <= 0) return;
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
      const wanted = options.wobble * 50 * strength * (dx * nx + dy * ny);
      velocity[index] += (wanted - velocity[index]) * near * 0.7;
      touched = true;
    });
    if (touched) start();
  }

  function press(event: PointerEvent) {
    const box = item.getBoundingClientRect();
    pressed = { x: event.clientX - box.left, y: event.clientY - box.top };
    if (!reducedMotion.matches && options.wobble > 0) dent(pressed, 420, 46);
  }

  function pressKey() {
    pressed = null;
  }

  function leave() {
    cursor = null;
  }

  const resize = new ResizeObserver(() => {
    if (!moving && !burst) settle();
  });
  resize.observe(item, { box: "border-box" });
  item.addEventListener("pointermove", follow, { passive: true });
  item.addEventListener("pointerleave", leave);
  item.addEventListener("pointerdown", press);
  item.addEventListener("keydown", pressKey);

  settle();
  if (reducedMotion.matches) {
    item.animate([{ opacity: 0 }, {}], 150);
  } else {
    grow.set(0.1);
    widen.set(0);
    const side = Math.random() < 0.5 ? -1 : 1;
    Object.assign(away, { x: -side * 14, y: DEPTH, vx: side * 260, vy: -260 });
    // An uneven breath, so that the bubble arrives wobbling.
    const tilt = Math.random() * 2 * Math.PI;
    for (let index = 0; index < POINTS; index++) {
      const angle = (index / POINTS) * 2 * Math.PI;
      velocity[index] =
        190 * Math.sin(2 * angle + tilt) + 120 * Math.sin(3 * angle - tilt);
    }
    start();
    reshape();
    draw();
  }

  const instance = {
    pop,
    set(next: Options) {
      options = { ...next, speed: Math.max(next.speed, 0.05) };
    },
    /** Its place in the layout moved by this much, so it floats from the old one. */
    shift(distance: number) {
      if (reducedMotion.matches || burst) return;
      away.y += distance;
      start();
      // The bubble that pushes it up dents it from below.
      if (distance > 0) dent({ x: width / 2, y: height }, 260, 70);
      draw();
    },
    destroy() {
      cancelAnimationFrame(frame);
      gone = true;
      resize.disconnect();
      item.removeEventListener("pointermove", follow);
      item.removeEventListener("pointerleave", leave);
      item.removeEventListener("pointerdown", press);
      item.removeEventListener("keydown", pressKey);
      bubbles.delete(item);
    },
  };
  bubbles.set(item, instance);
  return instance;
}
