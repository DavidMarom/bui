"use client";

import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";

type Size = "md" | "lg";

type AccordionContext = {
  id: string;
  open: string[];
  size: Size;
  headingLevel: number;
  toggle: (value: string) => void;
};

const Context = createContext<AccordionContext | null>(null);

function join(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type SketchAccordionProps = Omit<
  ComponentProps<"div">,
  "defaultValue" | "color"
> & {
  /** The open items. Set it to control the accordion. */
  value?: string[];
  /** The items that are open at first, when the accordion is not controlled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Lets more than one item be open at the same time. */
  multiple?: boolean;
  /** The level of the titles in the outline of the page, from 2 to 6. */
  headingLevel?: number;
  size?: Size;
  /** Any CSS color for the plus and minus signs. */
  color?: string;
  /** How far the lines between the items bend, in pixels. 0 keeps them straight. */
  sag?: number;
  /** How fast the animation plays: 2 is twice as fast, 0.5 is half as fast. */
  speed?: number;
};

export function SketchAccordion({
  value,
  defaultValue = [],
  onValueChange,
  multiple = false,
  headingLevel = 3,
  size = "md",
  color = "oklch(0.65 0.19 40)",
  sag = 14,
  speed = 1,
  className,
  style,
  children,
  ...props
}: SketchAccordionProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const strings = useRef<Strings>(null);
  const [own, setOwn] = useState(defaultValue);
  const open = value ?? own;

  useLayoutEffect(() => {
    const instance = createStrings(root.current!, id);
    strings.current = instance;
    return () => instance.destroy();
  }, [id]);

  // Before the next paint, so that an item that closes does not disappear first.
  useLayoutEffect(() => {
    strings.current?.set({ sag, speed });
    strings.current?.update();
  });

  function toggle(item: string) {
    const others = multiple ? open.filter((other) => other !== item) : [];
    const next = open.includes(item) ? others : [...others, item];
    setOwn(next);
    onValueChange?.(next);
  }

  return (
    <Context value={{ id, open, size, headingLevel, toggle }}>
      <div
        {...props}
        ref={root}
        className={join(
          "group/strings relative w-full text-zinc-900",
          // The ink draws the signs. It is the chosen color, darkened when needed
          // so that a pale color still has 3:1 contrast on white (WCAG 1.4.11).
          "[--sketch-ink:var(--sketch)] supports-[color:oklch(from_red_l_c_h)]:[--sketch-ink:oklch(from_var(--sketch)_min(l,0.6)_min(c,0.2)_h/1)]",
          "forced-colors:[--sketch-ink:ButtonText]!",
          className,
        )}
        style={{ "--sketch": color, ...style } as CSSProperties}
      >
        {children}
      </div>
    </Context>
  );
}

export type SketchAccordionItemProps = Omit<ComponentProps<"div">, "title"> & {
  /** Names the item in `value` and `defaultValue`. */
  value: string;
  title: ReactNode;
  disabled?: boolean;
};

export function SketchAccordionItem({
  value,
  title,
  disabled,
  className,
  children,
  ...props
}: SketchAccordionItemProps) {
  const group = useContext(Context);
  if (!group) throw new Error("SketchAccordionItem must be inside SketchAccordion.");

  const open = group.open.includes(value);
  const large = group.size === "lg";
  const id = `${group.id}-${encodeURIComponent(value)}`;
  const level = Math.min(6, Math.max(2, Math.round(group.headingLevel)));
  const Heading = `h${level}` as "h2" | "h3" | "h4" | "h5" | "h6";

  return (
    <div
      {...props}
      data-item=""
      className={join(
        "relative border-b border-zinc-500 group-data-drawn/strings:border-transparent forced-colors:border-[CanvasText]!",
        className,
      )}
    >
      <Heading className="m-0 text-[length:inherit]">
        <button
          type="button"
          id={`${id}-title`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          disabled={disabled}
          onClick={() => group.toggle(value)}
          className={join(
            "flex w-full cursor-pointer touch-manipulation items-center justify-between gap-4 rounded-lg text-start font-medium disabled:cursor-not-allowed disabled:text-zinc-500",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--sketch-ink)",
            large ? "min-h-18 px-2 py-4 text-xl" : "min-h-14 px-1 py-3 text-base",
          )}
        >
          <span className="min-w-0 wrap-anywhere">{title}</span>
          <svg
            aria-hidden="true"
            viewBox="-12 -12 24 24"
            fill="none"
            stroke={disabled ? "var(--color-zinc-400)" : "var(--sketch-ink)"}
            strokeWidth="2.6"
            strokeLinecap="round"
            className={join("shrink-0 overflow-visible", large ? "size-7" : "size-6")}
          >
            <path d="M-8.4 .5C-3-.5 3 .7 8.5-.3" />
            {/* This stroke falls over onto the other one when the item opens. */}
            <path
              data-stroke=""
              d="M-.4-8.4C.6-3-.6 3 .4 8.5"
              className="group-not-data-drawn/strings:in-aria-expanded:rotate-90"
            />
          </svg>
        </button>
      </Heading>
      <div data-panel="" hidden={!open} className="overflow-hidden">
        <div
          id={`${id}-panel`}
          role="region"
          aria-labelledby={`${id}-title`}
          inert={!open}
          className={join(
            "leading-relaxed text-zinc-700",
            large ? "px-2 pb-6 text-lg" : "px-1 pb-5 text-base",
          )}
        >
          {children}
        </div>
      </div>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-px w-full overflow-visible forced-colors:hidden"
      >
        <path
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="stroke-zinc-500"
        />
      </svg>
    </div>
  );
}

type Strings = ReturnType<typeof createStrings>;

const STEP = 1 / 480;
/** Each line is a row of points that pull on their neighbors. The ends are tied. */
const POINTS = 33;

type Spring = { value: number; velocity: number };

type Item = {
  node: HTMLElement;
  button: HTMLButtonElement;
  panel: HTMLElement;
  stroke: SVGElement;
  line: SVGPathElement;
  open: boolean;
  /** The height of the panel. */
  height: Spring;
  /** The stroke that turns a plus into a minus, from 0 to 1. */
  turn: Spring;
  /** How far each point of the line is from its place, and how fast it moves. */
  offset: Float64Array;
  velocity: Float64Array;
};

/**
 * Hangs the items on pen lines. An item drops open on a spring, and every line
 * below it is dragged along: its ends move first and its middle swings after
 * them. A cursor that crosses a line strums it.
 */
function createStrings(root: HTMLElement, seed: string) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;

  let items: Item[] = [];
  let options = { sag: 0, speed: 1 };
  let cursor: { x: number; y: number; time: number } | null = null;
  let frame = 0;
  let last = 0;
  let pending = 0;

  const isOpen = (button: HTMLElement) =>
    button.getAttribute("aria-expanded") === "true";

  /** The items of this accordion, without those of another one inside it. */
  function collect() {
    const known = new Map(items.map((item) => [item.node, item]));
    items = Array.from(root.querySelectorAll<HTMLElement>("[data-item]"))
      .filter((node) => node.parentElement!.closest("[data-drawn]") === root)
      .map((node) => {
        const found = known.get(node);
        if (found) return found;
        const button = node.querySelector("button")!;
        const open = isOpen(button);
        const item: Item = {
          node,
          button,
          panel: node.children[1] as HTMLElement,
          stroke: button.querySelector<SVGElement>("[data-stroke]")!,
          line: node.lastElementChild!.firstElementChild as SVGPathElement,
          open,
          height: { value: 0, velocity: 0 },
          turn: { value: open ? 1 : 0, velocity: 0 },
          offset: new Float64Array(POINTS),
          velocity: new Float64Array(POINTS),
        };
        rest(item);
        return item;
      });
  }

  const natural = ({ panel }: Item) =>
    (panel.firstElementChild as HTMLElement).offsetHeight;

  /** Lets the browser set the height again, so that the content can change. */
  function rest(item: Item) {
    item.panel.hidden = !item.open;
    item.panel.style.height = "";
    item.height = { value: item.open ? natural(item) : 0, velocity: 0 };
    item.turn = { value: item.open ? 1 : 0, velocity: 0 };
    item.offset.fill(0);
    item.velocity.fill(0);
    draw(item);
  }

  function step(
    part: Spring,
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

  function simulate(targets: number[], dt: number) {
    // How fast the end of each line moves down: all the items above it add up.
    let fall = 0;
    items.forEach((item, at) => {
      const before = item.height.value;
      step(item.height, targets[at], 24, 0.56, dt);
      step(item.turn, item.open ? 1 : 0, 26, 0.36, dt);
      if (item.height.value < 0) {
        // It shuts with a knock.
        item.height.value = 0;
        item.height.velocity *= -0.2;
      }
      fall += item.height.value - before;
      const { offset, velocity } = item;
      for (let index = 1; index < POINTS - 1; index++) {
        // The middle of the line is slower than its ends.
        offset[index] -= fall * 0.4 * Math.sin((index / (POINTS - 1)) * Math.PI);
        velocity[index] +=
          (85000 * (offset[index - 1] + offset[index + 1] - 2 * offset[index]) +
            40 * (velocity[index - 1] + velocity[index + 1] - 2 * velocity[index]) -
            10 * velocity[index]) *
          dt;
      }
      for (let index = 1; index < POINTS - 1; index++) {
        offset[index] += velocity[index] * dt;
      }
    });
  }

  function draw(item: Item) {
    const width = item.node.offsetWidth;
    if (!width) return;
    const own = hash + items.indexOf(item) * 3.7;
    const limit = Math.max(options.sag, 0);
    const count = Math.max(POINTS, Math.round(width / 9));
    const points = Array.from({ length: count }, (_, index) => {
      const place = (index / (count - 1)) * (POINTS - 1);
      const at = Math.min(Math.floor(place), POINTS - 2);
      const bend =
        item.offset[at] + (item.offset[at + 1] - item.offset[at]) * (place - at);
      const x = (index / (count - 1)) * width;
      const y =
        0.8 * Math.sin(x / 37 + own) +
        0.5 * Math.sin(x / 15 + own * 2) +
        (limit ? limit * Math.tanh(bend / limit) : 0);
      return `${x.toFixed(1)} ${y.toFixed(2)}`;
    });
    item.line.setAttribute("d", `M${points.join("L")}`);
    item.stroke.setAttribute(
      "transform",
      `rotate(${(item.turn.value * 90).toFixed(1)})`,
    );
  }

  function isResting({ height, turn, offset, velocity }: Item, target: number) {
    return (
      Math.abs(height.value - target) < 0.2 &&
      Math.abs(height.velocity) < 4 &&
      Math.abs(turn.velocity) < 0.05 &&
      offset.every((value) => Math.abs(value) < 0.06) &&
      velocity.every((value) => Math.abs(value) < 3)
    );
  }

  function tick(now: number) {
    frame = 0;
    if (reducedMotion.matches) return settle();
    pending += (last ? Math.min((now - last) / 1000, 1 / 20) : STEP) * options.speed;
    last = now;
    const targets = items.map((item) => (item.open ? natural(item) : 0));
    for (; pending >= STEP; pending -= STEP) simulate(targets, STEP);
    if (items.every((item, index) => isResting(item, targets[index]))) {
      return settle();
    }
    for (const item of items) {
      const { open, height, panel } = item;
      // A closed panel does not wait for the lines to come to rest.
      if (!open && height.value < 0.2 && Math.abs(height.velocity) < 4) {
        height.value = height.velocity = 0;
        panel.hidden = true;
      }
      panel.style.height = panel.hidden ? "" : `${height.value.toFixed(2)}px`;
      draw(item);
    }
    frame = requestAnimationFrame(tick);
  }

  function settle() {
    cancelAnimationFrame(frame);
    frame = last = pending = 0;
    items.forEach(rest);
  }

  /** Looks which items opened or closed. */
  function update() {
    collect();
    let changed = false;
    for (const item of items) {
      const open = isOpen(item.button);
      if (open === item.open) continue;
      item.open = open;
      changed = true;
      if (reducedMotion.matches) continue;
      // React hides a closed panel at once. It stays until it has shut.
      item.panel.hidden = false;
      item.panel.style.height = `${item.height.value.toFixed(2)}px`;
    }
    if (!changed) return;
    if (reducedMotion.matches) return settle();
    frame ||= requestAnimationFrame(tick);
  }

  /** A cursor that goes from one side of a line to the other strums it. */
  function strum(event: PointerEvent) {
    const from = cursor;
    cursor = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!from || event.pointerType === "touch" || options.sag <= 0) return;
    if (reducedMotion.matches || from.y === cursor.y) return;
    const box = root.getBoundingClientRect();
    const place = ((from.x + cursor.x) / 2 - box.left) / (box.width || 1);
    if (place < 0 || place > 1) return;
    const seconds = Math.max(cursor.time - from.time, 4) / 1000;
    const force = 330 * Math.tanh((cursor.y - from.y) / seconds / 700);
    for (const { line, velocity } of items) {
      const y = line.parentElement!.getBoundingClientRect().top;
      if (from.y < y === cursor.y < y) continue;
      for (let index = 1; index < POINTS - 1; index++) {
        const away = (index / (POINTS - 1) - place) / 0.08;
        velocity[index] += force * Math.exp(-away * away);
      }
      frame ||= requestAnimationFrame(tick);
    }
  }

  root.dataset.drawn = "";
  collect();
  const resize = new ResizeObserver(() => {
    if (!frame) settle();
  });
  resize.observe(root);
  window.addEventListener("pointermove", strum, { passive: true });

  return {
    update,
    set({ sag, speed }: typeof options) {
      options = { sag, speed: Math.max(speed, 0.05) };
    },
    destroy() {
      settle();
      resize.disconnect();
      window.removeEventListener("pointermove", strum);
      for (const { stroke } of items) stroke.removeAttribute("transform");
      delete root.dataset.drawn;
    },
  };
}
