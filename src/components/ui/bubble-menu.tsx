"use client";

import {
  cloneElement,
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
  type ReactElement,
} from "react";

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const Context = createContext<(() => void) | null>(null);

type Trigger = ReactElement<
  Pick<
    ComponentProps<"button">,
    "id" | "aria-haspopup" | "aria-expanded" | "aria-controls"
  >
>;

export type BubbleMenuProps = Omit<ComponentProps<"div">, "color" | "ref"> & {
  /** A button that opens the menu. The bubble comes out of it, and the menu has its name. */
  trigger: Trigger;
  /** Set it to control the menu. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the menu opens. It goes to the other side when there is no room. */
  side?: "bottom" | "top";
  /** Which edge of the button the menu lines up with. */
  align?: "start" | "center" | "end";
  /** Any CSS color for the bubble. */
  color?: string;
  /** How far the wall bulges out beside the active item, in pixels. 0 keeps it still. */
  bulge?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
  /** Shows the bright spots. */
  shine?: boolean;
};

/** Holds BubbleMenuItems. `className`, `style` and other props go to the menu. */
export function BubbleMenu({
  trigger,
  open,
  onOpenChange,
  side = "bottom",
  align = "start",
  color = "oklch(0.62 0.16 255)",
  bulge = 7,
  speed = 1,
  shine = true,
  className,
  style,
  children,
  onKeyDown,
  ...props
}: BubbleMenuProps) {
  const generated = useId();
  const id = props.id ?? generated;
  const triggerId = trigger.props.id ?? `${generated}-trigger`;
  const opener = useRef<HTMLSpanElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const bubble = useRef<Bubble>(null);
  /** What gets the focus when the menu opens. */
  const entry = useRef<Entry>("first");
  /** The letters typed in the last moment, to find an item by its text. */
  const typed = useRef({ text: "", time: 0 });
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;

  function change(next: boolean) {
    if (next === isOpen) return;
    setOwn(next);
    onOpenChange?.(next);
  }

  /** Closes the menu and gives the focus back to the button. */
  function leave() {
    (opener.current!.firstElementChild as HTMLElement | null)?.focus();
    change(false);
  }

  useLayoutEffect(() => {
    const instance = createBubble(menu.current!, opener.current!);
    bubble.current = instance;
    return () => instance.destroy();
  }, []);

  useLayoutEffect(() => {
    bubble.current?.set({ side, align, bulge, speed });
    bubble.current?.setOpen(isOpen, entry.current);
    if (!isOpen) entry.current = "first";
  });

  useEffect(() => {
    if (!isOpen) return;
    function press(event: PointerEvent) {
      const target = event.target as Node;
      if (menu.current!.contains(target) || opener.current!.contains(target)) return;
      setOwn(false);
      onOpenChange?.(false);
    }
    document.addEventListener("pointerdown", press);
    return () => document.removeEventListener("pointerdown", press);
  }, [isOpen, onOpenChange]);

  function getItems() {
    return Array.from(
      menu.current!.querySelectorAll<HTMLElement>("[role=menuitem]:enabled"),
    );
  }

  function press(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    if (key === "Escape" || key === "Tab") {
      // Tab goes on from the button.
      if (key === "Escape") event.preventDefault();
      leave();
      return;
    }
    const items = getItems();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const now = Date.now();
    const recent = now - typed.current.time < 700 ? typed.current.text : "";
    let next = {
      ArrowDown: at + 1,
      ArrowUp: at < 0 ? items.length - 1 : at - 1,
      Home: 0,
      End: items.length - 1,
    }[key];
    if (next === undefined) {
      if (key.length !== 1 || (key === " " && !recent)) return;
      const text = recent + key.toLocaleLowerCase();
      typed.current = { text, time: now };
      // The same letter again goes to the next item that starts with it.
      const same = [...text].every((letter) => letter === text[0]);
      const found = items.findIndex((_, index) => {
        const item = items[(at + (same ? 1 : 0) + index + items.length) % items.length];
        return item.textContent
          ?.trim()
          .toLocaleLowerCase()
          .startsWith(same ? text[0] : text);
      });
      event.preventDefault();
      if (found < 0) return;
      next = at + (same ? 1 : 0) + found;
    }
    event.preventDefault();
    items[(next + items.length) % items.length]?.focus();
  }

  return (
    <>
      <span
        ref={opener}
        className="contents"
        onClick={(event) => {
          if (event.defaultPrevented) return;
          // A click with the keyboard goes to the first item.
          entry.current = event.detail ? "menu" : "first";
          change(!isOpen);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          entry.current = event.key === "ArrowDown" ? "first" : "last";
          change(true);
        }}
      >
        {cloneElement(trigger, {
          id: triggerId,
          "aria-haspopup": "menu",
          "aria-expanded": isOpen,
          "aria-controls": id,
        })}
      </span>
      <div
        aria-labelledby={props["aria-label"] ? undefined : triggerId}
        {...props}
        ref={menu}
        id={id}
        role="menu"
        tabIndex={-1}
        // Popovers are above everything else on the page, so nothing cuts them off.
        popover="manual"
        onKeyDown={press}
        className={join(
          "fixed inset-auto m-0 w-max max-w-[min(20rem,calc(100vw-1.5rem))] min-w-44 overflow-visible rounded-[1.9rem] border border-transparent bg-transparent p-0 text-start text-base text-zinc-900 outline-none",
          // The ink draws the line. It is the bubble color, darkened when needed
          // so that a pale bubble still has 3:1 contrast on white (WCAG 1.4.11).
          // The tint is lightened when needed, so that the text stays readable.
          "[--bubble-ink:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-ink:oklch(from_var(--bubble)_min(l,0.6)_min(c,0.2)_h/1)]",
          "[--bubble-tint:var(--bubble)] supports-[color:oklch(from_red_l_c_h)]:[--bubble-tint:oklch(from_var(--bubble)_max(l,0.55)_c_h/1)]",
          "[--bubble-film:color-mix(in_oklab,var(--bubble-tint)_18%,white)]",
          "forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
          className,
        )}
        style={{ "--bubble": color, ...style } as CSSProperties}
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
        <div
          role="presentation"
          className="relative overflow-x-hidden overflow-y-auto overscroll-contain rounded-[1.9rem] p-2"
        >
          <Context value={leave}>{children}</Context>
        </div>
      </div>
    </>
  );
}

/**
 * One action. Call `event.preventDefault()` in `onClick` to keep the menu open.
 */
export function BubbleMenuItem({
  className,
  children,
  onClick,
  onPointerMove,
  onPointerLeave,
  ...props
}: ComponentProps<"button">) {
  const leave = useContext(Context);
  if (!leave) throw new Error("BubbleMenuItem must be inside a BubbleMenu.");

  return (
    <button
      type="button"
      {...props}
      role="menuitem"
      tabIndex={-1}
      // The focus follows the cursor, so that only one item is active.
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const item = event.currentTarget;
        if (event.pointerType !== "touch" && document.activeElement !== item) {
          item.focus({ preventScroll: true });
        }
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (document.activeElement === event.currentTarget) {
          event.currentTarget.closest<HTMLElement>("[role=menu]")?.focus();
        }
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) leave();
      }}
      className={join(
        "flex min-h-11 w-full cursor-pointer touch-manipulation items-center rounded-full px-4 py-1.5 text-start font-medium select-none",
        "focus:bg-(--bubble-ink)/16 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zinc-900",
        "disabled:cursor-not-allowed disabled:text-zinc-500",
        "forced-colors:focus:bg-[Highlight] forced-colors:focus:text-[HighlightText] forced-colors:focus:forced-color-adjust-none forced-colors:disabled:text-[GrayText]",
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-3 wrap-anywhere">
        {children}
      </span>
    </button>
  );
}

/** A line between two groups of items. */
export function BubbleMenuLine({ className, ...props }: ComponentProps<"div">) {
  return (
    <div {...props} role="separator" className={join("px-4 py-1.5", className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 4"
        preserveAspectRatio="none"
        fill="none"
        stroke="var(--bubble-ink)"
        strokeWidth="1.3"
        strokeLinecap="round"
        className="block h-1 w-full overflow-visible opacity-60"
      >
        <path d="M0 2.3Q18 .6 38 1.9T74 2.2T100 1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

type Bubble = ReturnType<typeof createBubble>;
type Entry = "first" | "last" | "menu";
type Point = { x: number; y: number };

const STEP = 1 / 480;
const POINTS = 120;
const DROPS = 26;
/** Seconds for the hole to run across the whole bubble. */
const BURST = 0.08;
/** Pixels between the button and the menu. */
const GAP = 10;
/** Pixels between the menu and the edge of the screen. */
const MARGIN = 12;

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
 * Blows the menu out of its button as a soap bubble that stretches around its
 * items, which drop into place one after the other. The wall bulges out beside
 * the active item, as if someone pushes it from inside. When the menu closes, it
 * bursts from the place of the click.
 */
function createBubble(menu: HTMLElement, opener: HTMLElement) {
  const [svg, content] = menu.children as unknown as [SVGSVGElement, HTMLElement];
  const [film, wall, light, splashes] = svg.children;
  const [glint, glow] = light.children;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  /** How far each point of the wall is pushed out of place, and how fast it moves. */
  const push = new Float64Array(POINTS);
  const velocity = new Float64Array(POINTS);
  const force = new Float64Array(POINTS);
  /** Where the active item wants each point. */
  const wanted = new Float64Array(POINTS);
  const grow = createSpring(23, 0.5);
  const widen = createSpring(19, 0.56);
  const float = createSpring(20, 0.75);
  /** The items on their way to their places, and the seconds until they start. */
  let arriving: {
    node: HTMLElement;
    spring: ReturnType<typeof createSpring>;
    wait: number;
  }[] = [];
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

  let options: {
    side: "bottom" | "top";
    align: "start" | "center" | "end";
    bulge: number;
    speed: number;
  } = { side: "bottom", align: "start", bulge: 0, speed: 1 };
  let open = false;
  let width = 0;
  let height = 0;
  let corner = 0;
  /** From the middle of the menu to the edge of its button. */
  let mouth: Point = { x: 0, y: 0 };
  let shape: ReturnType<typeof outline> = [];
  /** The wall and the hole, while the bubble bursts. */
  let burst: { edge: Point[]; from: Point; reach: number; age: number } | null = null;
  /** The last press, from the top left corner of the menu. */
  let pressed: Point | null = null;
  let moving = false;
  let frame = 0;
  let last = 0;
  let pending = 0;

  /** Puts the menu next to its button, on the side that has room. */
  function place() {
    const box = opener.firstElementChild?.getBoundingClientRect();
    if (!box) return;
    const { clientWidth: screenX, clientHeight: screenY } = document.documentElement;
    const room = {
      top: box.top - GAP - MARGIN,
      bottom: screenY - box.bottom - GAP - MARGIN,
    };
    const other = options.side === "top" ? "bottom" : "top";
    const needed = content.scrollHeight + 2;
    const side =
      room[options.side] < needed && room[other] > room[options.side]
        ? other
        : options.side;
    content.style.maxHeight = `${Math.max(120, room[side])}px`;
    width = menu.offsetWidth;
    height = menu.offsetHeight;
    corner = parseFloat(getComputedStyle(menu).borderTopLeftRadius) || 0;
    const rtl = getComputedStyle(menu).direction === "rtl";
    const middle = box.left + box.width / 2;
    const wish =
      options.align === "center"
        ? middle - width / 2
        : (options.align === "start") !== rtl
          ? box.left
          : box.right - width;
    const left = Math.max(MARGIN, Math.min(wish, screenX - width - MARGIN));
    const top = side === "bottom" ? box.bottom + GAP : box.top - GAP - height;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    mouth = {
      x: middle - left - width / 2,
      y: (side === "bottom" ? box.bottom : box.top) - top - height / 2,
    };
  }

  /** The size and the place of the bubble, without its dents. */
  function reshape() {
    const size = Math.max(0, grow.value);
    const wide = Math.max(0, widen.value);
    const short = Math.min(width, height, 130) * size;
    const w = Math.max(1, short * (1 - wide) + width * size * wide);
    const h = Math.max(1, short * (1 - wide) + height * size * wide);
    // It starts as a circle, and gets the corners of the menu as it widens.
    const round = corner + (short / 2) * Math.max(0, 1 - wide);
    const away = 1 - float.value;
    const x = (width - w) / 2 + mouth.x * away;
    const y = (height - h) / 2 + mouth.y * away;
    shape = outline(w, h, round, POINTS).map((point) => ({
      ...point,
      x: point.x + x,
      y: point.y + y,
    }));
  }

  /** The wall with its dents, `inset` pixels inside the real one. */
  function getWall(inset = 0) {
    const limit = Math.max(18, options.bulge * 1.6) * Math.max(0.01, Math.min(1, grow.value));
    return shape.map(({ x, y, nx, ny }, index) => {
      const out = limit * Math.tanh(push[index] / limit) - inset;
      return { x: x + nx * out, y: y + ny * out };
    });
  }

  /** Looks for the active item, and where it pushes the wall. */
  function lean() {
    const item = document.activeElement as HTMLElement | null;
    if (!open || !item?.matches("[role=menuitem]") || !content.contains(item)) {
      wanted.fill(0);
      return;
    }
    const middle = item.offsetTop + item.offsetHeight / 2 - content.scrollTop;
    const spread = item.offsetHeight * 0.6;
    shape.forEach(({ y, nx }, index) => {
      wanted[index] =
        options.bulge * nx * nx * Math.exp(-(((y - middle) / spread) ** 2));
    });
  }

  function settle() {
    moving = false;
    last = pending = 0;
    [grow, widen, float].forEach((spring) => spring.set(1));
    arriving.forEach(({ node }) => (node.style.transform = node.style.opacity = ""));
    arriving = [];
    drops.forEach((drop) => (drop.age = drop.life));
    if (!open) {
      burst = null;
      push.fill(0);
      velocity.fill(0);
      if (menu.matches(":popover-open")) menu.hidePopover();
      return;
    }
    place();
    reshape();
    lean();
    push.set(wanted);
    velocity.fill(0);
    draw();
  }

  function blow(entry: Entry) {
    burst = null;
    pressed = null;
    menu.inert = false;
    content.style.visibility = "";
    light.removeAttribute("visibility");
    film.removeAttribute("opacity");
    push.fill(0);
    velocity.fill(0);
    content.scrollTop = 0;
    if (!menu.matches(":popover-open")) menu.showPopover();
    settle();
    const items = menu.querySelectorAll<HTMLElement>("[role=menuitem]:enabled");
    const target =
      entry === "menu" ? menu : items[entry === "first" ? 0 : items.length - 1];
    (target ?? menu).focus({ preventScroll: entry !== "last" });
    if (reducedMotion.matches) {
      settle();
      menu.animate([{ opacity: 0 }, {}], 150);
      return;
    }
    [grow, widen, float].forEach((spring) => spring.set(0));
    arriving = Array.from(content.children, (node, index) => {
      const spring = createSpring(21, 0.48);
      spring.set(0);
      return { node: node as HTMLElement, spring, wait: 0.07 + index * 0.03 };
    });
    // An uneven breath, so that the bubble arrives wobbling.
    const tilt = Math.random() * 2 * Math.PI;
    for (let index = 0; index < POINTS; index++) {
      const angle = (index / POINTS) * 2 * Math.PI;
      velocity[index] =
        170 * Math.sin(2 * angle + tilt) + 110 * Math.sin(3 * angle - tilt);
    }
    start();
    reshape();
    draw();
  }

  function pop() {
    if (!menu.matches(":popover-open")) return;
    // It can't be used any more, and the page gets its clicks back.
    menu.inert = true;
    if (reducedMotion.matches) return settle();
    reshape();
    const edge = getWall();
    content.style.visibility = "hidden";
    light.setAttribute("visibility", "hidden");
    // Without a click in the menu it pops from its button.
    const from = pressed ?? { x: width / 2 + mouth.x, y: height / 2 + mouth.y };
    const distance = ({ x, y }: Point) => Math.hypot(x - from.x, y - from.y);
    const reach = Math.max(1, ...edge.map(distance));
    burst = { edge, from, reach, age: 0 };
    drops.forEach((drop, index) => {
      const at = Math.floor(((index + Math.random()) / DROPS) * POINTS) % POINTS;
      const { nx, ny } = shape[at];
      const throwing = 150 + 330 * Math.random();
      const turn = 0.9 * (Math.random() - 0.5);
      Object.assign(drop, {
        x: edge[at].x,
        y: edge[at].y,
        vx: (nx * Math.cos(turn) - ny * Math.sin(turn)) * throwing,
        vy: (ny * Math.cos(turn) + nx * Math.sin(turn)) * throwing,
        size: 2 + 6 * Math.random() ** 2,
        life: 0.28 + 0.26 * Math.random(),
        // Below 0 it waits for the hole.
        age: (-BURST * distance(edge[at])) / reach,
      });
    });
    drawBurst();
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
        drop.vy = drop.vy * (1 - 4 * dt) + 650 * dt;
      }
      return;
    }
    [grow, widen, float].forEach((spring) => spring.step(dt));
    for (const item of arriving) {
      if (item.wait > 0) item.wait -= dt;
      else item.spring.step(dt);
    }
    let total = 0;
    for (let index = 0; index < POINTS; index++) {
      const before = (index || POINTS) - 1;
      const after = (index + 1) % POINTS;
      // The bend that the active item wants does not pull on its neighbors.
      const bend = (at: number) => push[at] - wanted[at];
      force[index] =
        20000 * (bend(before) + bend(after) - 2 * bend(index)) +
        70 * (velocity[before] + velocity[after] - 2 * velocity[index]) -
        420 * bend(index) -
        9 * velocity[index];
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
    const inside = getWall(Math.min(Math.min(width, height) * grow.value * 0.12, 8));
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
    for (const { node, spring } of arriving) {
      const value = Math.max(0, spring.value);
      node.style.opacity = Math.min(1, value * 1.6).toFixed(3);
      node.style.transform = `translateY(${((1 - value) * (mouth.y < 0 ? -22 : 22)).toFixed(2)}px) scale(${(0.7 + 0.3 * value).toFixed(4)})`;
    }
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
    if (burst) {
      return burst.age > BURST && drops.every((drop) => drop.age >= drop.life);
    }
    return (
      [grow, widen, float].every((spring) => spring.resting()) &&
      arriving.every(({ spring, wait }) => wait <= 0 && spring.resting()) &&
      push.every((value, index) => Math.abs(value - wanted[index]) < 0.05) &&
      velocity.every((value) => Math.abs(value) < 1.5)
    );
  }

  function tick(now: number) {
    frame = 0;
    if (reducedMotion.matches) return settle();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    if (!burst) lean();
    for (; pending >= STEP; pending -= STEP) simulate(STEP);
    if (isResting()) return settle();
    if (burst) {
      drawBurst();
    } else {
      reshape();
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (!moving) last = 0;
    moving = true;
    frame ||= requestAnimationFrame(tick);
  }

  /** Another item is active, or none. */
  function shift() {
    if (!open || options.bulge <= 0) return;
    if (reducedMotion.matches) settle();
    else start();
  }

  function press(event: PointerEvent) {
    const box = menu.getBoundingClientRect();
    pressed = { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function pressKey() {
    pressed = null;
  }

  function refresh(event?: Event) {
    if (!open) return;
    if (event?.target === content) return shift();
    if (moving) place();
    else settle();
  }

  const resize = new ResizeObserver(() => refresh());
  resize.observe(menu, { box: "border-box" });
  menu.addEventListener("focusin", shift);
  menu.addEventListener("focusout", shift);
  menu.addEventListener("pointerdown", press);
  menu.addEventListener("keydown", pressKey);
  window.addEventListener("resize", refresh);
  window.addEventListener("scroll", refresh, { capture: true, passive: true });

  return {
    set(next: typeof options) {
      const moved = next.side !== options.side || next.align !== options.align;
      options = { ...next, speed: Math.max(next.speed, 0.05) };
      if (moved) refresh();
    },
    setOpen(next: boolean, entry: Entry) {
      if (next === open) return;
      open = next;
      if (next) blow(entry);
      else pop();
    },
    destroy() {
      cancelAnimationFrame(frame);
      frame = 0;
      resize.disconnect();
      menu.removeEventListener("focusin", shift);
      menu.removeEventListener("focusout", shift);
      menu.removeEventListener("pointerdown", press);
      menu.removeEventListener("keydown", pressKey);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", refresh, { capture: true });
      open = false;
      if (menu.matches(":popover-open")) menu.hidePopover();
    },
  };
}
