"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
} from "react";

type Size = "md" | "lg";

type TabsContext = {
  id: string;
  value?: string;
  size: Size;
  speed: number;
  shine: boolean;
  select: (value: string) => void;
};

const Context = createContext<TabsContext | null>(null);

function useTabs(name: string) {
  const tabs = useContext(Context);
  if (!tabs) throw new Error(`${name} must be inside JellyTabs.`);
  return tabs;
}

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** An id can't have spaces, but a value can. */
function toId(id: string, part: "tab" | "panel", value: string) {
  return `${id}-${part}-${encodeURIComponent(value)}`;
}

export type JellyTabsProps = Omit<
  ComponentProps<"div">,
  "defaultValue" | "color"
> & {
  /** The open tab. Set it to control the tabs. */
  value?: string;
  /** The tab that is open at first, when the tabs are not controlled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  size?: Size;
  /** Any CSS color for the jelly. */
  color?: string;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots on the jelly. */
  shine?: boolean;
};

/** Holds one JellyTabList, and a JellyTabPanel for each tab. */
export function JellyTabs({
  value,
  defaultValue,
  onValueChange,
  size = "md",
  color = "oklch(0.6 0.118 185)",
  speed = 1,
  shine = true,
  className,
  style,
  ...props
}: JellyTabsProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;

  function select(next: string) {
    if (next === current) return;
    setOwn(next);
    onValueChange?.(next);
  }

  return (
    <Context value={{ id, value: current, size, speed, shine, select }}>
      <div
        className={join(
          "flex w-full flex-col items-start gap-4 text-zinc-900",
          // The ink draws the lines. It is the jelly color, darkened when needed
          // so that a pale jelly still has 3:1 contrast on white (WCAG 1.4.11).
          // The fill is lightened when needed, so that the text on it is readable.
          "[--jelly-ink:var(--jelly)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-ink:oklch(from_var(--jelly)_min(l,0.6)_min(c,0.2)_h/1)]",
          "[--jelly-fill:color-mix(in_oklab,var(--jelly)_55%,white)] supports-[color:oklch(from_red_l_c_h)]:[--jelly-fill:oklch(from_var(--jelly)_max(l,0.72)_c_h/1)]",
          className,
        )}
        style={{ "--jelly": color, ...style } as CSSProperties}
        {...props}
      />
    </Context>
  );
}

/** Screen readers announce the list by its name, so it must have one. */
export type JellyTabListProps = ComponentProps<"div"> &
  (
    | { "aria-label": string; "aria-labelledby"?: string }
    | { "aria-label"?: string; "aria-labelledby": string }
  );

/** The row of tabs. */
export function JellyTabList({
  className,
  children,
  onKeyDown,
  ...props
}: JellyTabListProps) {
  const { id, size, speed, shine } = useTabs("JellyTabList");
  const root = useRef<HTMLDivElement>(null);
  const jelly = useRef<Jelly>(null);

  useLayoutEffect(() => {
    const instance = createJelly(root.current!, id);
    jelly.current = instance;
    return () => instance.destroy();
  }, [id]);

  // The open tab or the layout may have changed with any render.
  useEffect(() => {
    jelly.current?.setSpeed(speed);
    jelly.current?.update();
  });

  /** The arrow keys, Home and End go to another tab and open it. */
  function move(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    const list = event.currentTarget;
    const tabs = Array.from(
      list.querySelectorAll<HTMLButtonElement>("[role=tab]:enabled"),
    );
    const at = tabs.indexOf(event.target as HTMLButtonElement);
    if (at < 0 || event.defaultPrevented) return;
    const ahead = getComputedStyle(list).direction === "rtl" ? -1 : 1;
    const next = {
      ArrowRight: at + ahead,
      ArrowLeft: at - ahead,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length];
    tab.focus();
    tab.click();
  }

  return (
    <div
      {...props}
      ref={root}
      role="tablist"
      onKeyDown={move}
      className={join(
        "group/jelly relative isolate flex max-w-full flex-wrap border border-zinc-500 bg-white data-drawn:border-transparent",
        size === "lg" ? "rounded-[2rem] p-1.5" : "rounded-[1.6rem] p-1",
        "forced-colors:border-[CanvasText]!",
        className,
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
      {children}
    </div>
  );
}

export type JellyTabProps = Omit<ComponentProps<"button">, "value"> & {
  /** The JellyTabPanel with the same value opens with this tab. */
  value: string;
};

export function JellyTab({
  value,
  className,
  children,
  onClick,
  ...props
}: JellyTabProps) {
  const tabs = useTabs("JellyTab");
  const selected = tabs.value === value;

  return (
    <button
      {...props}
      type="button"
      role="tab"
      id={toId(tabs.id, "tab", value)}
      aria-selected={selected}
      aria-controls={toId(tabs.id, "panel", value)}
      // One stop for the Tab key; the arrow keys go from tab to tab.
      tabIndex={selected || tabs.value === undefined ? 0 : -1}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) tabs.select(value);
      }}
      className={join(
        "cursor-pointer touch-manipulation rounded-full font-medium text-zinc-700 select-none hover:text-zinc-950 aria-selected:text-zinc-950",
        "disabled:cursor-not-allowed disabled:text-zinc-400",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900",
        tabs.size === "lg" ? "min-h-13 px-7 text-lg" : "min-h-11 px-5 text-base",
        // A plain pill until the script draws the jelly.
        "group-not-data-drawn/jelly:aria-selected:bg-(--jelly-fill)",
        "forced-colors:text-[ButtonText] forced-colors:aria-selected:bg-[Highlight] forced-colors:aria-selected:text-[HighlightText] forced-colors:aria-selected:forced-color-adjust-none forced-colors:disabled:text-[GrayText]",
        className,
      )}
    >
      <span className="inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}

export type JellyTabPanelProps = ComponentProps<"div"> & { value: string };

/** What one tab shows. It stays in the page while another tab is open, but hidden. */
export function JellyTabPanel({
  value,
  className,
  ...props
}: JellyTabPanelProps) {
  const tabs = useTabs("JellyTabPanel");

  return (
    <div
      tabIndex={0}
      {...props}
      role="tabpanel"
      id={toId(tabs.id, "panel", value)}
      aria-labelledby={toId(tabs.id, "tab", value)}
      hidden={tabs.value !== value}
      className={join(
        "w-full rounded-lg leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--jelly-ink)",
        className,
      )}
    />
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
 * Flings the jelly from tab to tab. Its front edge shoots ahead and its back
 * edge is dragged after it, so it gets long and thin on the way. It knocks the
 * labels that it passes, splashes when it lands, and wobbles to rest.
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
  /** How far each label is knocked out of its place. */
  const labels = new Map<HTMLElement, ReturnType<typeof createEdge>>();

  let tab: HTMLElement | null = null;
  /** The edge in front, until it lands. */
  let front: { edge: typeof left; way: number; sideways: boolean } | null = null;
  let speed = 1;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  /** Finds the open tab and its place. The drawing starts at the border. */
  function measure() {
    const before = tab;
    tab = root.querySelector<HTMLElement>("[role=tab][aria-selected=true]");
    if (tab) {
      left.target = tab.offsetLeft + 1;
      right.target = left.target + tab.offsetWidth;
      top.target = tab.offsetTop + 1;
      bottom.target = top.target + tab.offsetHeight;
    }
    return before;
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

  function leave(from: HTMLElement, to: HTMLElement) {
    const dx = to.offsetLeft - from.offsetLeft;
    const dy = to.offsetTop - from.offsetTop;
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
      skin.hit(shape, way, 0, 420 * force);
      drops.throw(edge.target, top.value, bottom.value, way, force);
    } else {
      skin.hit(shape, 0, way, 300 * force);
    }
  }

  /** The jelly knocks each label that its front passes. */
  function knock(before: number, after: number) {
    for (const label of root.querySelectorAll<HTMLElement>("[role=tab] > span")) {
      const holder = label.parentElement!;
      const middle = holder.offsetLeft + holder.offsetWidth / 2;
      if (before < middle === after < middle) continue;
      if (holder.offsetTop + 1 !== top.target) continue;
      const spring = labels.get(label) ?? createEdge();
      spring.frequency = 26;
      spring.velocity -= 190 * Math.tanh(Math.abs(after - before) / 2);
      labels.set(label, spring);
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
    labels.forEach((label) => label.step(dt));
  }

  function draw() {
    const shown = tab ? "visible" : "hidden";
    body.setAttribute("visibility", shown);
    light.setAttribute("visibility", shown);
    drops.draw();
    labels.forEach(({ value }, label) => {
      label.style.transform = `translateY(${value.toFixed(2)}px)`;
    });
    if (!tab) return;

    // Longer one way is thinner the other, so the amount of jelly stays the same.
    const wide = Math.max(4, right.value - left.value);
    const high = Math.max(4, bottom.value - top.value);
    const long = wide / (right.target - left.target || 1);
    const tall = high / (bottom.target - top.target || 1);
    const width = wide * Math.min(1.1, Math.max(0.5, tall ** -0.4));
    const height = high * Math.min(1.12, Math.max(0.5, long ** -0.4));
    const x = (left.value + right.value - width) / 2;
    const y = (top.value + bottom.value - height) / 2;
    shape = outline(width, height, height / 2, POINTS);
    const limit = Math.min(width, height) * 0.22;
    const ring = (inset: number) =>
      shape.map((point, index) => {
        const out = limit * Math.tanh(skin.push[index] / limit) - inset;
        return { x: x + point.x + point.nx * out, y: y + point.y + point.ny * out };
      });
    body.setAttribute("d", curve(ring(0)));

    // The bright spots follow the upper left and lower right ends.
    const inside = ring(height * 0.17);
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
    const before = measure();
    if (reducedMotion.matches) {
      settle();
      if (before && tab && before !== tab) body.animate([{ opacity: 0 }, {}], 150);
      return;
    }
    if (before && tab && before !== tab) {
      leave(before, tab);
      moving = true;
    }
    if (!moving) return settle();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * speed;
    last = now;
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (
      [...edges, ...labels.values()].every((edge) => edge.resting()) &&
      skin.resting() &&
      drops.resting()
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
    sketch();
    if (!moving) settle();
  });
  resize.observe(root, { box: "border-box" });
  // The text of a tab can change size without the list.
  root
    .querySelectorAll("[role=tab]")
    .forEach((node) => resize.observe(node, { box: "border-box" }));
  sketch();
  settle();
  root.dataset.drawn = "";

  return {
    /** Follows the open tab on the next frame. */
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
