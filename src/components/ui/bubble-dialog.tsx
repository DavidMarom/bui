"use client";

import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type BubbleDialogProps = Omit<
  ComponentProps<"dialog">,
  "title" | "open" | "color"
> & {
  /** What the dialog is about. Screen readers announce it first. */
  title: ReactNode;
  /** A button that opens the dialog. The bubble comes out of it. */
  trigger?: ReactElement<{ "aria-haspopup"?: "dialog" }>;
  /** Set it to control the dialog. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Pops the bubble on a click outside it. When false, that only makes it wobble. */
  dismissible?: boolean;
  /** The name of the close button, for screen readers. */
  closeLabel?: string;
  /** Any CSS color for the bubble. */
  color?: string;
  /** How far a passing cursor pushes the sentences, in pixels. 0 keeps them still. */
  push?: number;
  /** How far a passing cursor bends the wall, in pixels. 0 keeps it still. */
  wobble?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots. */
  shine?: boolean;
};

/**
 * A button in a `<form method="dialog">` closes it. `className`, `style` and
 * other props go to the dialog.
 */
export function BubbleDialog({
  title,
  trigger,
  open,
  onOpenChange,
  dismissible = true,
  closeLabel = "Close",
  color = "oklch(0.62 0.16 255)",
  push = 16,
  wobble = 18,
  speed = 1,
  shine = true,
  className,
  style,
  children,
  ...props
}: BubbleDialogProps) {
  const id = useId();
  const opener = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const bubble = useRef<Bubble>(null);
  const shove = useRef<Shove>(null);
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;

  function change(next: boolean) {
    setOwn(next);
    onOpenChange?.(next);
  }

  useLayoutEffect(() => {
    const instance = createBubble(dialog.current!, opener.current!);
    bubble.current = instance;
    return () => instance.destroy();
  }, []);

  useEffect(() => {
    const instance = createShove(dialog.current!);
    shove.current = instance;
    return () => instance.destroy();
  }, []);

  useEffect(() => shove.current?.setPush(push), [push]);

  useEffect(() => {
    bubble.current?.set({ dismissible, wobble, speed, change });
    bubble.current?.setOpen(isOpen);
  });

  const look = { "--bubble": color, ...style } as CSSProperties;
  const colors = join(
    // The ink draws the line. It is the bubble color, darkened when needed
    // so that a pale bubble still has 3:1 contrast on white (WCAG 1.4.11).
    // The tint is lightened when needed, so that the text stays readable.
    "[--bubble-ink:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-ink:oklch(from_var(--bubble)_min(l,0.6)_min(c,0.2)_h/1)]",
    "[--bubble-tint:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-tint:oklch(from_var(--bubble)_max(l,0.55)_c_h/1)]",
    "[--bubble-film:color-mix(in_oklab,var(--bubble-tint)_16%,white)]",
  );

  return (
    <>
      <span
        ref={opener}
        className="contents"
        onClick={(event) => {
          if (!event.defaultPrevented) change(true);
        }}
      >
        {trigger && cloneElement(trigger, { "aria-haspopup": "dialog" })}
      </span>
      <dialog
        aria-labelledby={`${id}-title`}
        {...props}
        ref={dialog}
        className={join(
          "fixed inset-0 m-auto h-fit max-h-[calc(100dvh-4rem)] w-[min(28rem,calc(100vw-2.5rem))] max-w-none flex-col overflow-visible rounded-[2.5rem] border border-transparent bg-transparent p-0 text-start text-zinc-900 open:flex",
          "backdrop:bg-zinc-950/40 backdrop:transition-opacity backdrop:duration-200 starting:backdrop:opacity-0",
          colors,
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          className,
        )}
        style={look}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
        >
          <path
            fill="var(--bubble-film)"
            stroke="var(--bubble-ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <g
            fill="none"
            stroke="white"
            strokeLinecap="round"
            className={shine ? undefined : "hidden"}
          >
            <path strokeWidth="7" />
            <path strokeWidth="5" opacity="0.8" />
          </g>
        </svg>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <h2
            id={`${id}-title`}
            className="pt-8 pr-18 pb-3 pl-9 text-xl leading-snug font-semibold text-balance wrap-anywhere"
          >
            {toSentences(title)}
          </h2>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-9 pt-1 pb-9 leading-relaxed wrap-anywhere">
            {toSentences(children)}
          </div>
          {/* Last, so that the first control of the content gets the focus. */}
          <button
            type="button"
            aria-label={closeLabel}
            onClick={() => change(false)}
            className="absolute top-5 right-5 grid size-11 cursor-pointer place-items-center rounded-full hover:bg-(--bubble-ink)/15 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-zinc-900"
          >
            <svg
              aria-hidden="true"
              viewBox="-10 -10 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-5"
            >
              <path d="M-6.5-6.2C-2-2.4 2.3 1.8 6.4 6.6M6.3-6.6C2-2 -2 2.2-6.6 6.3" />
            </svg>
          </button>
        </div>
      </dialog>
      {/* The pieces of the bubble. They are on top of the page, but not in its way. */}
      <div
        popover="manual"
        aria-hidden="true"
        className={join(
          "pointer-events-none fixed m-0 overflow-visible border-0 bg-transparent p-0 forced-colors:hidden",
          colors,
        )}
        style={look}
      >
        <svg className="size-full overflow-visible">
          <path fill="var(--bubble-film)" />
          <path
            fill="none"
            stroke="var(--bubble-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g fill="var(--bubble-film)" stroke="var(--bubble-ink)" strokeWidth="1.6">
            {Array.from({ length: DROPS }, (_, index) => (
              <circle key={index} />
            ))}
          </g>
        </svg>
      </div>
    </>
  );
}

/** Text styles that stay inside their sentence. */
const inline = new Set<unknown>(
  "a abbr b br cite code del em i ins kbd mark q s small span strong sub sup time u wbr".split(" "),
);
/** Elements that have sentences of their own. */
const blocks = new Set<unknown>([
  Fragment,
  ..."article blockquote div h3 h4 h5 h6 li ol p section ul".split(" "),
]);

/** Wraps each sentence in a span, so that it can move without the others. */
function toSentences(children: ReactNode): ReactNode {
  const result: ReactNode[] = [];
  let sentence: ReactNode[] = [];

  function end() {
    if (!sentence.length) return;
    result.push(
      <span key={result.length} data-bubble-text="" className="relative">
        {sentence}
      </span>,
    );
    sentence = [];
  }

  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) {
      if (typeof child !== "string" && typeof child !== "number") {
        end();
        result.push(child);
        continue;
      }
      for (const part of `${child}`.split(/(?<=[.!?…]["'”’)\]]*\s+)/)) {
        sentence.push(part);
        if (/[.!?…]["'”’)\]]*\s+$/.test(part)) end();
      }
    } else if (inline.has(child.type)) {
      sentence.push(child);
    } else {
      end();
      const inner = child.props.children;
      result.push(
        blocks.has(child.type) && inner != null
          ? cloneElement(child, undefined, toSentences(inner))
          : child,
      );
    }
  }
  end();
  return result;
}

type Bubble = ReturnType<typeof createBubble>;

const STEP = 1 / 480;
const POINTS = 128;
const DROPS = 34;
/** Seconds for the hole to run across the whole bubble. */
const BURST = 0.1;
/** How far from the wall the cursor still bends it, in pixels. */
const WALL_REACH = 44;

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
 * Blows the dialog out of its button as a soap bubble that floats to the middle
 * of the screen, grows around the content and wobbles. When it closes, a hole
 * runs across it from the place of the click and it bursts into drops. The
 * browser closes the real dialog at once, so the page never waits for the drops.
 */
function createBubble(dialog: HTMLDialogElement, opener: HTMLElement) {
  const [svg, content] = dialog.children as unknown as [SVGSVGElement, HTMLElement];
  const [wall, light] = svg.children;
  const [glint, glow] = light.children;
  const pieces = dialog.nextElementSibling as HTMLElement;
  const [film, torn, splashes] = pieces.firstElementChild!.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /** How far each point of the wall is pushed out of place, and how fast it moves. */
  const push = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  /** The size of the bubble: it starts round, and then stretches to the full size. */
  const grow = createSpring(19, 0.5);
  const widen = createSpring(15.5, 0.56);
  const float = createSpring(15, 0.72);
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

  let options = {
    dismissible: true,
    wobble: 0,
    speed: 1,
    change: (open: boolean): void => void open,
  };
  let open = false;
  let width = 0;
  let height = 0;
  let corner = 0;
  /** The top left corner of the dialog on the screen. */
  let place: Point = { x: 0, y: 0 };
  /** From the middle of the dialog to its button. */
  let start: Point = { x: 0, y: 0 };
  let shape: ReturnType<typeof outline> = [];
  /** The wall and the hole, while the bubble bursts. */
  let burst: { edge: Point[]; from: Point; reach: number; age: number } | null = null;
  /** The last press, from the top left corner of the dialog. */
  let pressed: (Point & { outside: boolean }) | null = null;
  let cursor: (Point & { time: number }) | null = null;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function measure() {
    const box = dialog.getBoundingClientRect();
    if (!box.width) return;
    width = box.width;
    height = box.height;
    place = { x: box.left, y: box.top };
    corner = parseFloat(getComputedStyle(dialog).borderTopLeftRadius) || 0;
  }

  /** The size and the place of the bubble, without its dents. */
  function reshape() {
    const size = Math.max(0, grow.value);
    const wide = Math.max(0, widen.value);
    const short = Math.min(width, height) * size;
    const w = Math.max(1, short * (1 - wide) + width * size * wide);
    const h = Math.max(1, short * (1 - wide) + height * size * wide);
    // It starts as a circle, and gets the corners of the dialog as it widens.
    const round = corner + (short / 2) * Math.max(0, 1 - wide);
    const away = 1 - float.value;
    const x = (width - w) / 2 + start.x * away;
    const y = (height - h) / 2 + start.y * away;
    shape = outline(w, h, round, POINTS).map((point) => ({
      ...point,
      x: point.x + x,
      y: point.y + y,
    }));
  }

  /** The wall with its dents, `inset` pixels inside the real one. */
  function getWall(inset = 0) {
    const limit = 26 * Math.max(0.01, Math.min(1, grow.value));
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
    [grow, widen, float].forEach((spring) => spring.set(1));
    drops.forEach((drop) => (drop.age = drop.life));
    burst = null;
    if (pieces.matches(":popover-open")) pieces.hidePopover();
    if (!open) return;
    measure();
    reshape();
    draw();
  }

  function blow() {
    const button = opener.firstElementChild?.getBoundingClientRect();
    dialog.showModal();
    settle();
    if (reducedMotion.matches) {
      dialog.animate([{ opacity: 0 }, {}], 150);
      return;
    }
    start = button?.width
      ? {
          x: button.left + button.width / 2 - place.x - width / 2,
          y: button.top + button.height / 2 - place.y - height / 2,
        }
      : { x: 0, y: 60 };
    [grow, widen, float].forEach((spring) => spring.set(0));
    // An uneven breath, so that the bubble arrives wobbling.
    const tilt = Math.random() * 2 * Math.PI;
    for (let index = 0; index < POINTS; index++) {
      const angle = (index / POINTS) * 2 * Math.PI;
      velocity[index] =
        230 * Math.sin(2 * angle + tilt) + 150 * Math.sin(3 * angle - tilt);
    }
    animate();
    reshape();
    draw();
  }

  /** Closes the dialog and leaves the pieces of the bubble in its place. */
  function pop() {
    if (!moving) reshape();
    const edge = getWall();
    if (dialog.open) dialog.close();
    if (reducedMotion.matches || !edge.length) return settle();
    // A key press has no position, so it pops from the top.
    const from = pressed ?? { x: width / 2, y: 0 };
    const distance = ({ x, y }: Point) => Math.hypot(x - from.x, y - from.y);
    const reach = Math.max(1, ...edge.map(distance));
    burst = { edge, from, reach, age: 0 };
    drops.forEach((drop, index) => {
      const at = Math.floor(((index + Math.random()) / DROPS) * POINTS) % POINTS;
      const { nx, ny } = shape[at];
      const throwing = 190 + 420 * Math.random();
      const turn = 0.9 * (Math.random() - 0.5);
      Object.assign(drop, {
        x: edge[at].x,
        y: edge[at].y,
        vx: (nx * Math.cos(turn) - ny * Math.sin(turn)) * throwing,
        vy: (ny * Math.cos(turn) + nx * Math.sin(turn)) * throwing,
        size: 3 + 8 * Math.random() ** 2,
        life: 0.34 + 0.3 * Math.random(),
        // Below 0 it waits for the hole.
        age: (-BURST * distance(edge[at])) / reach,
      });
    });
    Object.assign(pieces.style, {
      left: `${place.x}px`,
      top: `${place.y}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
    if (!pieces.matches(":popover-open")) pieces.showPopover();
    animate();
    drawPieces();
  }

  /** Hits the wall at the point that is nearest to this place. */
  function dent(from: Point, strength: number) {
    getWall().forEach((point, index) => {
      const away = Math.hypot(point.x - from.x, point.y - from.y) / 60;
      velocity[index] -= strength * Math.exp(-away * away);
    });
    animate();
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
        drop.vy = drop.vy * (1 - 4 * dt) + 700 * dt;
      }
      return;
    }
    [grow, widen, float].forEach((spring) => spring.step(dt));
    let total = 0;
    for (let index = 0; index < POINTS; index++) {
      const before = (index || POINTS) - 1;
      const after = (index + 1) % POINTS;
      force[index] =
        20000 * (push[before] + push[after] - 2 * push[index]) +
        70 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
        330 * push[index] -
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
    wall.setAttribute("d", curve(getWall(), true));
    const inside = getWall(Math.min(Math.min(width, height) * grow.value * 0.1, 15));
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
    light.setAttribute(
      "opacity",
      `${Math.min(1, Math.max(0, grow.value * 2 - 0.6)).toFixed(3)}`,
    );

    // The content arrives with the bubble.
    const away = 1 - float.value;
    const shown = Math.min(1, Math.max(0, widen.value * 3 - 1.9));
    content.style.opacity = moving ? shown.toFixed(3) : "";
    content.style.transform = moving
      ? `translate(${(start.x * away).toFixed(2)}px, ${(start.y * away).toFixed(2)}px) scale(${(0.5 + 0.5 * Math.max(0, widen.value)).toFixed(4)})`
      : "";
  }

  function drawPieces() {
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
    torn.setAttribute(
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
    if (burst) {
      return burst.age > BURST && drops.every((drop) => drop.age >= drop.life);
    }
    return (
      [grow, widen, float].every((spring) => spring.resting()) &&
      push.every((value) => Math.abs(value) < 0.05) &&
      velocity.every((value) => Math.abs(value) < 1.5)
    );
  }

  function tick(now: number) {
    frame = 0;
    if (reducedMotion.matches) return settle();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    if (!burst) measure();
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (isResting()) return settle();
    if (burst) {
      drawPieces();
    } else {
      reshape();
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function animate() {
    if (!moving) last = 0;
    moving = true;
    frame ||= requestAnimationFrame(tick);
  }

  /** The cursor drags the wall along: in as it enters, and out as it leaves. */
  function follow(event: PointerEvent) {
    // Hold still for touch, and while someone selects text.
    if (event.pointerType === "touch" || event.buttons) {
      cursor = null;
      return;
    }
    const from = cursor;
    const to = {
      x: event.clientX - place.x,
      y: event.clientY - place.y,
      time: event.timeStamp,
    };
    cursor = to;
    if (!from || !open || options.wobble <= 0 || reducedMotion.matches) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return;
    const seconds = Math.max(to.time - from.time, 4) / 1000;
    // A faster cursor bends it further, up to the limit.
    const strength =
      (options.wobble * 50 * Math.tanh(distance / seconds / 900)) / distance;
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
      const near = 1 - gap / WALL_REACH;
      if (near <= 0) return;
      const { nx, ny } = shape[index];
      const wanted = strength * (dx * nx + dy * ny);
      velocity[index] += (wanted - velocity[index]) * near * 0.7;
      touched = true;
    });
    if (touched) animate();
  }

  function press(event: PointerEvent) {
    const point = { x: event.clientX - place.x, y: event.clientY - place.y };
    const outside =
      event.target === dialog &&
      (point.x < 0 || point.y < 0 || point.x > width || point.y > height);
    pressed = { ...point, outside };
  }

  /** A press and a release outside the bubble, so not a selection that ends there. */
  function click(event: MouseEvent) {
    if (event.target !== dialog || !pressed?.outside) return;
    if (options.dismissible) {
      options.change(false);
    } else if (!reducedMotion.matches) {
      dent(
        {
          x: Math.min(Math.max(pressed.x, 0), width),
          y: Math.min(Math.max(pressed.y, 0), height),
        },
        1500,
      );
    }
  }

  function pressKey() {
    pressed = null;
  }

  /** Escape, or the back button of a phone. */
  function cancel(event: Event) {
    if (event.target !== dialog) return;
    event.preventDefault();
    options.change(false);
  }

  /** The browser closed it, for example with a form. */
  function closed(event: Event) {
    if (event.target === dialog && open) options.change(false);
  }

  function refresh() {
    if (open && !moving) settle();
  }

  const resize = new ResizeObserver(refresh);
  resize.observe(dialog, { box: "border-box" });
  dialog.addEventListener("pointerdown", press);
  dialog.addEventListener("pointermove", follow, { passive: true });
  dialog.addEventListener("click", click);
  dialog.addEventListener("keydown", pressKey);
  dialog.addEventListener("cancel", cancel);
  dialog.addEventListener("close", closed);
  window.addEventListener("resize", refresh);

  return {
    set(next: typeof options) {
      options = { ...next, speed: Math.max(next.speed, 0.05) };
    },
    setOpen(next: boolean) {
      if (next === open) return;
      open = next;
      if (next) {
        pressed = cursor = null;
        blow();
      } else {
        pop();
      }
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      dialog.removeEventListener("pointerdown", press);
      dialog.removeEventListener("pointermove", follow);
      dialog.removeEventListener("click", click);
      dialog.removeEventListener("keydown", pressKey);
      dialog.removeEventListener("cancel", cancel);
      dialog.removeEventListener("close", closed);
      window.removeEventListener("resize", refresh);
      open = false;
      if (dialog.open) dialog.close();
      if (pieces.matches(":popover-open")) pieces.hidePopover();
    },
  };
}

type Shove = ReturnType<typeof createShove>;

/** How far from the text the cursor still pushes it, in pixels. */
const REACH = 36;

/**
 * Pushes the sentences along the way the cursor moves, as if it brushes past
 * them. They swing back on soft springs when it stops or leaves.
 */
function createShove(root: HTMLElement) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const springs = new WeakMap<Element, ReturnType<typeof createSpring>>();
  let cursor: (Point & { time: number }) | null = null;
  /** Where the cursor went since the last frame, and its speed in pixels per second. */
  let path: Point[] = [];
  let speed: Point = { x: 0, y: 0 };
  let push = 0;
  let frame = 0;
  let last = 0;
  let pending = 0;
  /** While a button is down everything holds still, so that clicks and selections land. */
  let held = false;

  function createSpring() {
    return { x: 0, y: 0, vx: 0, vy: 0, toX: 0, toY: 0 };
  }

  /** The sentences of each block of text, without those of another component. */
  function findGroups() {
    const groups = new Map<Element, ReturnType<typeof measure>[]>();
    for (const node of root.querySelectorAll<HTMLElement>("[data-bubble-text]")) {
      if (node.closest("dialog") !== root) continue;
      const block = node.parentElement!;
      groups.set(block, [...(groups.get(block) ?? []), measure(node)]);
    }
    return [...groups.values()];
  }

  /** Where the lines of a sentence are when nothing pushes it. */
  function measure(node: HTMLElement) {
    const spring = springs.get(node) ?? createSpring();
    springs.set(node, spring);
    const lines = Array.from(node.getClientRects(), (line) => ({
      left: line.left - spring.x,
      right: line.right - spring.x,
      top: line.top - spring.y,
      bottom: line.bottom - spring.y,
    }));
    return { node, spring, lines };
  }

  /** 1 when the cursor passed over these lines, down to 0 at the end of its reach. */
  function nearness(lines: ReturnType<typeof measure>["lines"]) {
    const distances = lines.flatMap(({ left, right, top, bottom }) =>
      path.map(({ x, y }) =>
        Math.hypot(
          Math.max(left - x, 0, x - right),
          Math.max(top - y, 0, y - bottom),
        ),
      ),
    );
    return Math.max(0, 1 - Math.min(...distances) / REACH);
  }

  function shove(sentences: ReturnType<typeof measure>[]) {
    const near = nearness(sentences.flatMap(({ lines }) => lines));
    if (!near) return;
    // A faster cursor pushes harder, up to the limit.
    const force = push / (Math.hypot(speed.x, speed.y) + 250);
    for (const { spring, lines } of sentences) {
      // The whole block moves, so that its sentences do not collide. The others
      // move less, by no more than the space between two sentences.
      const less = Math.min(0.3, 3.6 / push) * (1 - nearness(lines));
      const amount = force * (1 - less);
      spring.toX += (amount * speed.x - spring.toX) * near;
      // Less up and down, so that the lines stay apart.
      spring.toY += (amount * speed.y * 0.6 - spring.toY) * near;
    }
  }

  function tick(now: number) {
    frame = 0;
    if (held) {
      last = 0;
      path = [];
      return;
    }
    const groups = findGroups();
    if (path.length && push) groups.forEach(shove);
    path = [];
    const elapsed = last ? Math.min((now - last) / 1000, 1 / 20) : STEP;
    last = now;
    pending += elapsed;
    const steps = Math.floor(pending / STEP);
    pending -= steps * STEP;

    let moving = false;
    for (const { node, spring } of groups.flat()) {
      for (let step = 0; step < steps; step++) {
        spring.vx += (260 * (spring.toX - spring.x) - 11 * spring.vx) * STEP;
        spring.vy += (260 * (spring.toY - spring.y) - 11 * spring.vy) * STEP;
        spring.x += spring.vx * STEP;
        spring.y += spring.vy * STEP;
      }
      // The push fades once the cursor stops or moves on.
      const fade = Math.exp(-elapsed / 0.12);
      spring.toX *= fade;
      spring.toY *= fade;
      const resting =
        Math.hypot(spring.toX, spring.toY) < 0.05 &&
        Math.hypot(spring.x, spring.y) < 0.05 &&
        Math.hypot(spring.vx, spring.vy) < 1;
      if (resting || reducedMotion.matches) {
        Object.assign(spring, createSpring());
      } else {
        moving = true;
      }
      // Not a transform, which has no effect on text that wraps.
      node.style.left = `${spring.x.toFixed(2)}px`;
      node.style.top = `${spring.y.toFixed(2)}px`;
    }
    if (moving) update();
    else last = 0;
  }

  function update() {
    frame ||= requestAnimationFrame(tick);
  }

  function follow(event: PointerEvent) {
    held = event.buttons > 0;
    if (event.pointerType === "touch" || held) {
      cursor = null;
      return;
    }
    const from = cursor;
    cursor = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!from || reducedMotion.matches) return;
    const dx = cursor.x - from.x;
    const dy = cursor.y - from.y;
    const seconds = Math.max(cursor.time - from.time, 4) / 1000;
    speed = { x: dx / seconds, y: dy / seconds };
    // Points in between, so that a fast cursor does not jump over a line.
    const count = Math.min(Math.ceil(Math.hypot(dx, dy) / 12), 20);
    for (let index = 1; index <= count; index++) {
      path.push({
        x: from.x + (dx * index) / count,
        y: from.y + (dy * index) / count,
      });
    }
    update();
  }

  function leave() {
    cursor = null;
  }

  function press() {
    held = true;
  }

  function release() {
    if (!held) return;
    held = false;
    update();
  }

  root.addEventListener("pointermove", follow);
  root.addEventListener("pointerleave", leave);
  root.addEventListener("pointerdown", press);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  return {
    setPush(next: number) {
      push = next;
    },
    destroy() {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", follow);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    },
  };
}
