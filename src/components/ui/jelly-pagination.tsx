"use client";

import {
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type JellyPaginationProps = Omit<
  ComponentProps<"nav">,
  "color" | "children"
> & {
  /** How many pages there are. */
  pages: number;
  /** The current page, from 1. Set it to control the pagination. */
  page?: number;
  /** The page at first, when the pagination is not controlled. */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** How many pages to show on each side of the current one. */
  siblings?: number;
  size?: "md" | "lg";
  /** Any CSS color for the jelly. */
  color?: string;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots on the jelly. */
  shine?: boolean;
  /** The names of the two arrows, for screen readers. */
  previousLabel?: string;
  nextLabel?: string;
  /** The name of a page, for screen readers. */
  getPageLabel?: (page: number) => string;
};

/**
 * The pages to show: the first, the last, and the ones around the current page.
 * The number of places never changes, so that the arrows stay where they are.
 */
function getPlaces(pages: number, page: number, siblings: number) {
  const range = (from: number, to: number) =>
    Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
  const middle = 2 * siblings + 1;
  if (pages <= middle + 4) return range(1, pages);
  if (page <= siblings + 3) return [...range(1, middle + 2), "end", pages];
  if (page >= pages - siblings - 2) {
    return [1, "start", ...range(pages - middle - 1, pages)];
  }
  return [1, "start", ...range(page - siblings, page + siblings), "end", pages];
}

export function JellyPagination({
  pages,
  page,
  defaultPage = 1,
  onPageChange,
  siblings = 1,
  size = "md",
  color = "oklch(0.6 0.118 185)",
  speed = 1,
  shine = true,
  previousLabel = "Previous page",
  nextLabel = "Next page",
  getPageLabel = (page) => `Page ${page}`,
  className,
  style,
  ref,
  ...props
}: JellyPaginationProps) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const jelly = useRef<Jelly>(null);
  const [own, setOwn] = useState(defaultPage);
  /** How many siblings fit in the space that there is. */
  const [room, setRoom] = useState(Infinity);
  /** What screen readers say after a change. */
  const [said, setSaid] = useState("");

  const total = Math.max(1, Math.floor(pages) || 1);
  const current = Math.min(Math.max(Math.round(page ?? own) || 1, 1), total);
  const around = Math.min(Math.max(0, Math.floor(siblings) || 0), room);

  useImperativeHandle(ref, () => root.current!);

  useLayoutEffect(() => {
    const instance = createJelly(track.current!, id);
    jelly.current = instance;
    return () => instance.destroy();
  }, [id]);

  // The page or the layout may have changed with any render.
  useLayoutEffect(() => {
    jelly.current?.setSpeed(speed);
    jelly.current?.update(current);
  });

  useLayoutEffect(() => {
    const node = root.current!;
    function measure() {
      const width = size === "lg" ? 48 : 40;
      // The two arrows, the first and last page, the two gaps and the current page.
      const spare = (node.clientWidth - 14) / width - 7;
      if (node.clientWidth) setRoom(Math.max(0, Math.floor(spare / 2)));
    }
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    measure();
    return () => resize.disconnect();
  }, [size]);

  function go(next: number) {
    if (next < 1 || next > total || next === current) return;
    setOwn(next);
    setSaid(getPageLabel(next));
    onPageChange?.(next);
  }

  const button = join(
    "grid cursor-pointer touch-manipulation place-items-center rounded-full font-medium text-zinc-700 tabular-nums select-none hover:text-zinc-950 aria-[current]:text-zinc-950",
    "aria-disabled:cursor-not-allowed aria-disabled:text-zinc-400",
    "focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-zinc-900",
    size === "lg" ? "h-13 w-12 text-lg" : "h-11 w-10 text-base",
    // A plain pill until the script draws the jelly.
    "group-not-data-drawn/jelly:aria-[current]:bg-(--jelly-fill)",
    "forced-colors:text-[ButtonText] forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-[current]:bg-[Highlight] forced-colors:aria-[current]:text-[HighlightText] forced-colors:aria-[current]:forced-color-adjust-none",
  );

  function arrow(label: string, step: 1 | -1) {
    const off = current + step < 1 || current + step > total;
    return (
      <li>
        {/* It is not really disabled at the end, so that it keeps the focus. */}
        <button
          type="button"
          aria-label={label}
          aria-disabled={off || undefined}
          onClick={() => go(current + step)}
          className={button}
        >
          <span data-arrow={step}>
            <svg
              aria-hidden="true"
              viewBox="-10 -10 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={join("size-5", step < 0 ? "ltr:-scale-x-100" : "rtl:-scale-x-100")}
            >
              <path d="M-2.6-5.7Q.4-2.6 3.3.1Q.5 2.4-2.8 5.9" />
            </svg>
          </span>
        </button>
      </li>
    );
  }

  return (
    <nav
      aria-label={props["aria-labelledby"] ? undefined : "Pages"}
      {...props}
      ref={root}
      className={join(
        "flex w-full justify-center text-zinc-900",
        // The ink draws the lines. It is the jelly color, darkened when needed
        // so that a pale jelly still has 3:1 contrast on white (WCAG 1.4.11).
        // The fill is lightened when needed, so that the text on it is readable.
        "[--jelly-ink:var(--jelly)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-ink:oklch(from_var(--jelly)_min(l,0.6)_min(c,0.2)_h/1)]",
        "[--jelly-fill:color-mix(in_oklab,var(--jelly)_55%,white)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-fill:oklch(from_var(--jelly)_max(l,0.72)_c_h/1)]",
        className,
      )}
      style={{ "--jelly": color, ...style } as CSSProperties}
    >
      <div
        ref={track}
        className={join(
          "group/jelly relative isolate max-w-full border border-zinc-500 bg-white data-drawn:border-transparent",
          size === "lg" ? "rounded-[2rem] p-1.5" : "rounded-[1.6rem] p-1",
          "forced-colors:border-[CanvasText]!",
        )}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px -z-10 size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
        >
          <path
            fill="none"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-zinc-500"
          />
          <path
            fill="var(--jelly-fill)"
            stroke="var(--jelly-ink)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <g
            fill="none"
            stroke="white"
            strokeLinecap="round"
            className={shine ? undefined : "hidden"}
          >
            <path strokeWidth="3.4" opacity="0.85" />
            <path strokeWidth="2.6" opacity="0.6" />
          </g>
          <g fill="var(--jelly-fill)" stroke="var(--jelly-ink)">
            {Array.from({ length: DROPS }, (_, index) => (
              <circle key={index} visibility="hidden" />
            ))}
          </g>
        </svg>
        <ul className="flex flex-wrap justify-center">
          {arrow(previousLabel, -1)}
          {getPlaces(total, current, around).map((place) => (
            <li key={place}>
              {typeof place === "number" ? (
                <button
                  type="button"
                  data-page={place}
                  aria-label={getPageLabel(place)}
                  aria-current={place === current ? "page" : undefined}
                  onClick={() => go(place)}
                  className={button}
                >
                  <span>{place}</span>
                </button>
              ) : (
                <span
                  aria-hidden="true"
                  className={join(
                    "grid place-items-center text-zinc-500 select-none",
                    size === "lg" ? "h-13 w-12" : "h-11 w-10",
                  )}
                >
                  …
                </span>
              )}
            </li>
          ))}
          {arrow(nextLabel, 1)}
        </ul>
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
    </nav>
  );
}

type Jelly = ReturnType<typeof createJelly>;

const STEP = 1 / 480;
const POINTS = 88;
const DROPS = 10;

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
 * Flings the jelly from page to page. Its front edge shoots ahead and its back
 * edge is dragged after it, and it knocks the numbers that it passes. In a long
 * list the jelly stays in the middle: there the numbers rush through it and drag
 * it along, until it springs back.
 */
function createJelly(root: HTMLElement, seed: string) {
  const svg = root.firstElementChild as SVGSVGElement;
  const [track, body, light, splashes] = svg.children;
  const [glint, glow] = light.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const left = createEdge();
  const right = createEdge();
  const top = createEdge();
  const bottom = createEdge();
  const edges = [left, right, top, bottom];
  const skin = createSkin();
  let shape: ReturnType<typeof outline> = [];
  const drops = createDrops(splashes.children);
  /** How far the text of each button is from its place. */
  const labels = new Map<
    HTMLElement,
    { x: ReturnType<typeof createEdge>; y: ReturnType<typeof createEdge> }
  >();

  let current = 0;
  /** Where each number was after the last render, by page. */
  let places = new Map<string, Point>();
  /** The edge in front, until it lands. */
  let front: { edge: typeof left; way: number; sideways: boolean } | null = null;
  let speed = 1;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  /** Finds the place of the current page. The drawing starts at the border. */
  function measure() {
    const button = root.querySelector<HTMLElement>("[aria-current]");
    if (!button) return;
    left.target = button.offsetLeft + 1;
    right.target = left.target + button.offsetWidth;
    top.target = button.offsetTop + 1;
    bottom.target = top.target + button.offsetHeight;
  }

  function getButtons() {
    return Array.from(root.querySelectorAll<HTMLElement>("[data-page]"));
  }

  function findPlaces() {
    return new Map(
      getButtons().map((button): [string, Point] => [
        button.dataset.page!,
        { x: button.offsetLeft, y: button.offsetTop },
      ]),
    );
  }

  function getLabel(node: HTMLElement) {
    const found = labels.get(node);
    if (found) return found;
    const label = { x: createEdge(), y: createEdge() };
    label.x.frequency = 24;
    label.y.frequency = 26;
    labels.set(node, label);
    return label;
  }

  function sketch() {
    const { offsetWidth: width, offsetHeight: height } = root;
    const corner = parseFloat(getComputedStyle(root).borderTopLeftRadius) || 0;
    if (width) track.setAttribute("d", sketchBox(width, height, corner, seed));
  }

  function settle() {
    moving = false;
    front = null;
    last = pending = 0;
    measure();
    edges.forEach((edge) => edge.snap());
    skin.snap();
    drops.snap();
    labels.forEach((_, label) => (label.style.transform = ""));
    labels.clear();
    draw();
  }

  function leave(dx: number, dy: number) {
    const sideways = Math.abs(dx) >= Math.abs(dy);
    left.frequency = dx > 0 ? 21 : 38;
    right.frequency = dx > 0 ? 38 : 21;
    top.frequency = dy > 0 ? 24 : 38;
    bottom.frequency = dy > 0 ? 38 : 24;
    const way = Math.sign(sideways ? dx : dy) || 1;
    front = {
      edge: sideways ? (way > 0 ? right : left) : way > 0 ? bottom : top,
      way,
      sideways,
    };
  }

  function land() {
    const { edge, way, sideways } = front!;
    const force = Math.tanh(Math.abs(edge.velocity) / 900);
    front = null;
    if (sideways) {
      skin.hit(shape, way, 0, 320 * force);
      drops.throw(edge.target, top.value, bottom.value, way, force);
    } else {
      skin.hit(shape, 0, way, 260 * force);
    }
  }

  /** The jelly knocks each number that its front passes. */
  function knock(before: number, after: number) {
    for (const button of getButtons()) {
      const middle = button.offsetLeft + button.offsetWidth / 2;
      if (before < middle === after < middle) continue;
      if (button.offsetTop + 1 !== top.target) continue;
      getLabel(button.firstElementChild as HTMLElement).y.velocity -=
        190 * Math.tanh(Math.abs(after - before) / 2);
    }
  }

  function simulate(dt: number) {
    const before = front?.edge.value ?? 0;
    edges.forEach((edge) => edge.step(dt));
    if (front) {
      const { edge, way, sideways } = front;
      if (sideways) knock(before, edge.value);
      if ((edge.target - edge.value) * way <= 0) land();
    }
    skin.step(dt);
    drops.step(dt);
    labels.forEach(({ x, y }) => {
      x.step(dt);
      y.step(dt);
    });
  }

  function draw() {
    drops.draw();
    labels.forEach(({ x, y }, label) => {
      label.style.transform = `translate(${x.value.toFixed(2)}px, ${y.value.toFixed(2)}px)`;
    });

    // Longer one way is thinner the other, so the amount of jelly stays the same.
    const wide = Math.max(4, right.value - left.value);
    const high = Math.max(4, bottom.value - top.value);
    const long = wide / (right.target - left.target || 1);
    const tall = high / (bottom.target - top.target || 1);
    const width = wide * Math.min(1.1, Math.max(0.5, tall ** -0.4));
    const height = high * Math.min(1.12, Math.max(0.5, long ** -0.4));
    const x = (left.value + right.value - width) / 2;
    const y = (top.value + bottom.value - height) / 2;
    shape = outline(width, height, Math.min(width, height) / 2, POINTS);
    const limit = Math.min(width, height) * 0.22;
    const ring = (inset: number) =>
      shape.map((point, index) => {
        const out = limit * Math.tanh(skin.push[index] / limit) - inset;
        return { x: x + point.x + point.nx * out, y: y + point.y + point.ny * out };
      });
    body.setAttribute("d", curve(ring(0)));

    // The bright spots follow the upper left and lower right ends.
    const inside = ring(height * 0.15);
    const arc = (from: number, to: number) =>
      inside
        .filter((_, index) => {
          const { nx, ny } = shape[index];
          const angle = (Math.atan2(ny, nx) + 2 * Math.PI) % (2 * Math.PI);
          return angle >= from && angle <= to;
        })
        .map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`)
        .join("L");
    const [upper, lower] = [arc(3.5, 4.3), arc(0.5, 1)];
    glint.setAttribute("d", upper && `M${upper}`);
    glow.setAttribute("d", lower && `M${lower}`);
  }

  function tick(now: number) {
    frame = 0;
    if (!moving || reducedMotion.matches) return settle();
    measure();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      edges.every((edge) => edge.resting()) &&
      Array.from(labels.values()).every(({ x, y }) => x.resting() && y.resting()) &&
      skin.resting() &&
      drops.resting()
    ) {
      return settle();
    }
    draw();
    start();
  }

  function start() {
    frame ||= requestAnimationFrame(tick);
  }

  /** The numbers slide from their old places to the new ones. */
  function slide(next: Map<string, Point>, way: number) {
    for (const button of getButtons()) {
      const place = next.get(button.dataset.page!)!;
      const before = places.get(button.dataset.page!);
      // A new number comes in from the side.
      const from = before?.y === place.y ? before.x : place.x + way * button.offsetWidth;
      if (from === place.x) continue;
      getLabel(button.firstElementChild as HTMLElement).x.value += from - place.x;
    }
  }

  function update(page: number) {
    const before = { page: current, x: left.target, y: top.target };
    current = page;
    const next = findPlaces();
    measure();
    if (!before.page || page === before.page) {
      places = next;
      // Another width or number of pages: everything goes there at once.
      if (!moving || left.target !== before.x) settle();
      return;
    }
    if (reducedMotion.matches) {
      places = next;
      settle();
      body.animate([{ opacity: 0 }, {}], 150);
      return;
    }
    const way = Math.sign(page - before.page);
    slide(next, way);
    places = next;
    const dx = left.target - before.x;
    const dy = top.target - before.y;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      leave(dx, dy);
    } else {
      // The numbers drag the jelly along on their way through it.
      const ahead = getComputedStyle(root).direction === "rtl" ? -way : way;
      front = null;
      left.frequency = ahead > 0 ? 24 : 34;
      right.frequency = ahead > 0 ? 34 : 24;
      left.velocity -= ahead * (ahead > 0 ? 620 : 300);
      right.velocity -= ahead * (ahead > 0 ? 300 : 620);
      skin.hit(shape, -ahead, 0, 190);
    }
    const arrow = root.querySelector<HTMLElement>(`[data-arrow="${way}"]`);
    if (arrow && page - before.page === way) getLabel(arrow).x.velocity += way * 170;
    moving = true;
    start();
  }

  const resize = new ResizeObserver(() => {
    sketch();
    places = findPlaces();
    if (!moving) settle();
  });
  resize.observe(root, { box: "border-box" });
  sketch();
  settle();
  root.dataset.drawn = "";

  return {
    /** Goes to the current page, which has just been rendered. */
    update,
    setSpeed(next: number) {
      speed = Math.max(next, 0.05);
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      labels.forEach((_, label) => (label.style.transform = ""));
      delete root.dataset.drawn;
    },
  };
}
