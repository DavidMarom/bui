"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

type Side = "top" | "bottom" | "left" | "right";

export type BubbleTooltipProps = Omit<
  ComponentProps<"span">,
  "content" | "color" | "children"
> & {
  /** What the bubble says. Text only: people can't reach a link or button in it. */
  content: ReactNode;
  /** One element that can have focus, such as a button or a link. */
  children: ReactElement;
  /** Where the bubble appears. It moves to another side when there is no room. */
  side?: Side;
  /** Milliseconds that the cursor rests on the element before the bubble appears. */
  delay?: number;
  /** Any CSS color for the bubble. */
  color?: string;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots. */
  shine?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** `className`, `style` and other props go to the bubble. */
export function BubbleTooltip({
  content,
  children,
  side = "top",
  delay = 250,
  color = "oklch(0.62 0.16 255)",
  speed = 1,
  shine = true,
  onOpenChange,
  className,
  style,
  ...props
}: BubbleTooltipProps) {
  const generated = useId();
  const id = props.id ?? generated;
  const root = useRef<HTMLSpanElement>(null);
  const bubble = useRef<Bubble>(null);

  useLayoutEffect(() => {
    const instance = createBubble(root.current!);
    bubble.current = instance;
    return () => instance.destroy();
  }, []);

  useEffect(() => {
    bubble.current?.set({ side, delay, speed, onOpenChange });
    bubble.current?.refresh();
  });

  // Screen readers read the text after the name of the element.
  useEffect(() => {
    const trigger = root.current!.firstElementChild!;
    const others = (trigger.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter((other) => other && other !== id);
    trigger.setAttribute("aria-describedby", [...others, id].join(" "));
    return () => {
      if (others.length) {
        trigger.setAttribute("aria-describedby", others.join(" "));
      } else {
        trigger.removeAttribute("aria-describedby");
      }
    };
  }, [id, children]);

  return (
    <span ref={root} className="relative inline-flex max-w-full">
      {children}
      <span
        {...props}
        id={id}
        role="tooltip"
        // Popovers are above everything else on the page, so nothing cuts them off.
        popover="manual"
        className={join(
          "fixed inset-auto m-0 w-max max-w-[min(16rem,calc(100vw-2rem))] cursor-default overflow-visible rounded-[1.4rem] border border-transparent bg-transparent px-4.5 py-2.5 text-start text-sm leading-5 font-medium text-balance whitespace-normal text-zinc-900",
          // The ink draws the line. It is the bubble color, darkened when needed
          // so that a pale bubble still has 3:1 contrast on white (WCAG 1.4.11).
          // The tint is lightened when needed, so that the text stays readable.
          "[--bubble-ink:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-ink:oklch(from_var(--bubble)_min(l,0.6)_min(c,0.2)_h/1)]",
          "[--bubble-tint:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-tint:oklch(from_var(--bubble)_max(l,0.55)_c_h/1)]",
          "[--bubble-film:color-mix(in_oklab,var(--bubble-tint)_28%,white)]",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          className,
        )}
        style={{ "--bubble": color, ...style } as CSSProperties}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
        >
          <g
            fill="var(--bubble-film)"
            stroke="var(--bubble-ink)"
            strokeWidth="1.4"
          >
            {Array.from({ length: STEPS.length + DROPS }, (_, index) => (
              <circle key={index} />
            ))}
          </g>
          <path
            fill="var(--bubble-film)"
            stroke="var(--bubble-ink)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <g
            fill="none"
            stroke="white"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={shine ? undefined : "hidden"}
          >
            <path strokeWidth="3.4" />
            <path strokeWidth="2.6" opacity="0.8" />
          </g>
        </svg>
        <span className="relative block wrap-anywhere">{content}</span>
      </span>
    </span>
  );
}

type Bubble = ReturnType<typeof createBubble>;
type Point = { x: number; y: number };

const STEP = 1 / 480;
const POINTS = 96;
const DROPS = 14;
/** The small bubbles between the element and the big one: distance and size. */
const STEPS = [
  { away: 4.5, size: 2.4 },
  { away: 12.8, size: 4 },
];
/** Pixels between the element and the bubble. */
const GAP = 20;
/** Pixels between the bubble and the edge of the screen. */
const MARGIN = 12;
/** Milliseconds to get the cursor from the element to the bubble. */
const GRACE = 180;

const directions: Record<Side, Point> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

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
function spring(frequency: number, damping: number) {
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
      return Math.abs(this.value - 1) < 0.002 && Math.abs(this.velocity) < 0.03;
    },
  };
}

/**
 * Blows the tooltip out of its element as a soap bubble: two small bubbles
 * first, and then a big one that grows around the text and wobbles. It pops
 * into drops when it closes, or when someone touches it.
 */
function createBubble(root: HTMLElement) {
  const tip = root.lastElementChild as HTMLElement;
  const [svg, label] = tip.children as unknown as [SVGSVGElement, HTMLElement];
  const [circles, wall, light] = svg.children;
  const [glint, glow] = light.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /** How far each point of the wall is pushed out of place, and how fast it moves. */
  const push = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  /** The size of the bubble: it starts round, and then stretches to the full width. */
  const grow = spring(26, 0.45);
  const widen = spring(20, 0.52);
  const steps = STEPS.map((step, index) => ({
    ...step,
    node: circles.children[index],
    scale: spring(34, 0.38),
    /** Seconds until it appears. */
    wait: 0,
  }));
  const drops = Array.from(circles.children)
    .slice(STEPS.length)
    .map((node) => ({ node, x: 0, y: 0, vx: 0, vy: 0, size: 0, age: 1, life: 1 }));

  let options: {
    side: Side;
    delay: number;
    speed: number;
    onOpenChange?: (open: boolean) => void;
  } = { side: "top", delay: 0, speed: 1 };
  let state: "closed" | "open" | "popping" = "closed";
  let width = 0;
  let height = 0;
  let corner = 0;
  /** The direction from the element to the bubble. */
  let way = directions.top;
  /** The middle of the edge that faces the element, from the middle of the bubble. */
  let mouth: Point = { x: 0, y: 0 };
  let shape: ReturnType<typeof outline> = [];
  /** Seconds until the big bubble starts to grow. */
  let wait = 0;
  let moving = false;
  let timer = 0;
  let frame = 0;
  let last = 0;
  let pending = 0;

  /** Puts the bubble next to the element, on the first side that has room. */
  function place() {
    const box = root.firstElementChild!.getBoundingClientRect();
    const { clientWidth: screenX, clientHeight: screenY } =
      document.documentElement;
    width = tip.offsetWidth;
    height = tip.offsetHeight;
    corner = parseFloat(getComputedStyle(tip).borderTopLeftRadius) || 0;
    const room: Record<Side, number> = {
      top: box.top - height,
      bottom: screenY - box.bottom - height,
      left: box.left - width,
      right: screenX - box.right - width,
    };
    const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
    const order: Side[] = [options.side, opposite[options.side], "top", "bottom"];
    const side =
      order.find((side) => room[side] >= GAP + MARGIN) ??
      (room.top > room.bottom ? "top" : "bottom");
    way = directions[side];

    const middleX = box.left + box.width / 2;
    const middleY = box.top + box.height / 2;
    const fit = (value: number, size: number, screen: number) =>
      Math.max(MARGIN, Math.min(value, screen - size - MARGIN));
    const left = way.x
      ? middleX + way.x * (box.width / 2 + GAP + width / 2) - width / 2
      : fit(middleX - width / 2, width, screenX);
    const top = way.y
      ? middleY + way.y * (box.height / 2 + GAP + height / 2) - height / 2
      : fit(middleY - height / 2, height, screenY);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;

    // The small bubbles stay in front of the element when the big one can't.
    const along = (value: number, size: number) => {
      const limit = Math.max(0, size / 2 - Math.min(corner, size / 2));
      return Math.max(-limit, Math.min(value, limit));
    };
    mouth = {
      x: way.x ? (-way.x * width) / 2 : along(middleX - left - width / 2, width),
      y: way.y ? (-way.y * height) / 2 : along(middleY - top - height / 2, height),
    };
    // Fractions of a pixel, because the box can start on one.
    svg.setAttribute("viewBox", `${-width / 2} ${-height / 2} ${width} ${height}`);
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
    const limit = Math.min(width, height) * 0.24 * Math.max(grow.value, 0.01);
    // The bubble starts at the element and moves away as it grows.
    const back = 1 - Math.min(1, Math.max(0, grow.value));
    return shape.map(({ x, y, nx, ny }, index) => {
      const out = limit * Math.tanh(push[index] / limit) - inset;
      return {
        x: x + nx * out + mouth.x * back,
        y: y + ny * out + mouth.y * back,
      };
    });
  }

  function settle() {
    moving = false;
    last = pending = wait = 0;
    push.fill(0);
    velocity.fill(0);
    grow.set(1);
    widen.set(1);
    steps.forEach((step) => {
      step.scale.set(1);
      step.wait = 0;
    });
    drops.forEach((drop) => (drop.age = drop.life));
    if (state === "popping") hide();
    if (state !== "open") return;
    place();
    reshape();
    draw();
  }

  function hide() {
    state = "closed";
    if (tip.matches(":popover-open")) tip.hidePopover();
  }

  function open() {
    clearTimeout(timer);
    if (state === "open") return;
    const again = state === "popping";
    state = "open";
    if (!again) tip.showPopover();
    tip.style.pointerEvents = "";
    settle();
    if (reducedMotion.matches) {
      tip.animate([{ opacity: 0 }, {}], 150);
    } else {
      grow.set(0);
      widen.set(0);
      steps.forEach((step, index) => {
        step.scale.set(0);
        step.wait = index * 0.045;
      });
      wait = 0.08;
      // An uneven breath, so that the bubble arrives wobbling.
      const tilt = Math.random() * 2 * Math.PI;
      for (let index = 0; index < POINTS; index++) {
        const angle = (index / POINTS) * 2 * Math.PI;
        velocity[index] =
          130 * Math.sin(2 * angle + tilt) + 80 * Math.sin(3 * angle - tilt);
      }
      reshape();
      draw();
      start();
    }
    options.onOpenChange?.(true);
  }

  function close() {
    clearTimeout(timer);
    if (state !== "open") return;
    if (reducedMotion.matches || grow.value < 0.3) {
      hide();
      settle();
    } else {
      state = "popping";
      // The element gets the cursor back at once.
      tip.style.pointerEvents = "none";
      const edge = getWall();
      const small = Math.min(width, height);
      drops.forEach((drop, index) => {
        const at =
          Math.floor(((index + Math.random()) / DROPS) * POINTS) % POINTS;
        const { nx, ny } = shape[at];
        const throwing = small * (2.5 + 4 * Math.random());
        const turn = 0.9 * (Math.random() - 0.5);
        Object.assign(drop, {
          ...edge[at],
          vx: (nx * Math.cos(turn) - ny * Math.sin(turn)) * throwing,
          vy: (ny * Math.cos(turn) + nx * Math.sin(turn)) * throwing,
          size: small * (0.035 + 0.06 * Math.random()),
          life: 0.2 + 0.2 * Math.random(),
          age: 0,
        });
      });
      draw();
      start();
    }
    options.onOpenChange?.(false);
  }

  function simulate(dt: number) {
    if (state === "open") {
      for (const step of steps) {
        if (step.wait > 0) step.wait -= dt;
        else step.scale.step(dt);
      }
      if (wait > 0) {
        wait -= dt;
      } else {
        grow.step(dt);
        widen.step(dt);
        stepWall(dt);
      }
    }
    for (const drop of drops) {
      if (drop.age >= drop.life) continue;
      drop.age += dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vx *= 1 - 5 * dt;
      drop.vy = drop.vy * (1 - 5 * dt) + 420 * dt;
    }
  }

  function stepWall(dt: number) {
    let total = 0;
    for (let index = 0; index < POINTS; index++) {
      const before = (index || POINTS) - 1;
      const after = (index + 1) % POINTS;
      force[index] =
        25000 * (push[before] + push[after] - 2 * push[index]) +
        70 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
        560 * push[index] -
        7 * velocity[index];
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
    const whole = state === "open";
    const size = Math.max(0, grow.value);
    const seen = whole && size > 0.02;
    wall.setAttribute("visibility", seen ? "visible" : "hidden");
    light.setAttribute("visibility", seen ? "visible" : "hidden");
    if (seen) {
      wall.setAttribute("d", curve(getWall(), true));
      const inside = getWall(Math.min(Math.min(width, height) * size * 0.17, 8));
      glint.setAttribute("d", curve(findArc(inside, 3.45, 4.25), false));
      glow.setAttribute("d", curve(findArc(inside, 0.3, 1.15), false));
      light.setAttribute("opacity", `${Math.min(1, Math.max(0, size * 2 - 0.6))}`);
    }

    // The text arrives with the bubble, and is gone as soon as it pops.
    const shown = Math.min(1, Math.max(0, widen.value * 3.5 - 2.4));
    label.style.opacity = whole ? `${shown}` : "0";
    label.style.transform =
      whole && moving ? `scale(${(0.4 + 0.6 * widen.value).toFixed(4)})` : "";

    for (const { node, away, size, scale } of steps) {
      const r = whole ? size * Math.max(0, scale.value) : 0;
      node.setAttribute("visibility", r ? "visible" : "hidden");
      node.setAttribute("r", r.toFixed(2));
      node.setAttribute("cx", (mouth.x - way.x * (GAP - away)).toFixed(2));
      node.setAttribute("cy", (mouth.y - way.y * (GAP - away)).toFixed(2));
    }
    for (const { node, x, y, size, age, life } of drops) {
      const left = age >= life ? 0 : 1 - (age / life) ** 3;
      node.setAttribute("visibility", left ? "visible" : "hidden");
      if (!left) continue;
      node.setAttribute("r", (size * left).toFixed(2));
      node.setAttribute("cx", x.toFixed(2));
      node.setAttribute("cy", y.toFixed(2));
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
    if (drops.some((drop) => drop.age < drop.life)) return false;
    if (state !== "open") return true;
    return (
      wait <= 0 &&
      [grow, widen, ...steps.map(({ scale }) => scale)].every((part) =>
        part.resting(),
      ) &&
      push.every((value) => Math.abs(value) < 0.05) &&
      velocity.every((value) => Math.abs(value) < 1.5)
    );
  }

  function tick(now: number) {
    frame = 0;
    if (reducedMotion.matches) return settle();
    pending +=
      (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) {
      if (state === "open") reshape();
      simulate(STEP);
    }
    if (isResting()) return settle();
    if (state === "open") reshape();
    draw();
    frame = requestAnimationFrame(tick);
  }

  function start() {
    moving = true;
    last = 0;
    frame ||= requestAnimationFrame(tick);
  }

  function enter(event: PointerEvent) {
    clearTimeout(timer);
    // A tap opens it instead: see tap().
    if (event.pointerType === "touch" || state === "open") return;
    timer = window.setTimeout(open, Math.max(0, options.delay));
  }

  function leave(event: PointerEvent) {
    clearTimeout(timer);
    if (event.pointerType === "touch") return;
    // It stays while its element has keyboard focus.
    if (root.querySelector(":focus-visible")) return;
    timer = window.setTimeout(close, GRACE);
  }

  function focus(event: FocusEvent) {
    if ((event.target as Element).matches(":focus-visible")) open();
  }

  function tap(event: MouseEvent) {
    const { pointerType } = event as PointerEvent;
    if (pointerType === "touch" && !tip.contains(event.target as Node)) open();
  }

  /** A press pops it, on the bubble, on its element or anywhere else. */
  function press(event: PointerEvent) {
    clearTimeout(timer);
    const inside = root.contains(event.target as Node);
    if (inside || event.pointerType === "touch") close();
  }

  function pressKey(event: KeyboardEvent) {
    if (event.key === "Escape") close();
  }

  function refresh() {
    if (state !== "open") return;
    if (!moving) return settle();
    place();
  }

  const resize = new ResizeObserver(refresh);
  resize.observe(tip, { box: "border-box" });
  root.addEventListener("pointerenter", enter);
  root.addEventListener("pointerleave", leave);
  root.addEventListener("focusin", focus);
  root.addEventListener("focusout", close);
  root.addEventListener("click", tap);
  document.addEventListener("pointerdown", press);
  document.addEventListener("keydown", pressKey);
  window.addEventListener("resize", refresh);
  window.addEventListener("scroll", refresh, { capture: true, passive: true });

  return {
    /** Looks again at the size of the bubble and the place of its element. */
    refresh,
    set(next: typeof options) {
      options = { ...next, speed: Math.max(next.speed, 0.05) };
    },
    destroy() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("focusin", focus);
      root.removeEventListener("focusout", close);
      root.removeEventListener("click", tap);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", pressKey);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", refresh, { capture: true });
      hide();
    },
  };
}
