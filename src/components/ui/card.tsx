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
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";

function join(...classes: (string | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type CardProps = Omit<ComponentProps<"div">, "color"> & {
  /** Any CSS color for the hand-drawn border. */
  color?: string;
  /** How far the sentences lean toward the cursor, in pixels. 0 keeps them still. */
  pull?: number;
};

export function Card({
  color = "oklch(0.552 0.016 285.938)",
  pull = 12,
  className,
  style,
  children,
  ...props
}: CardProps) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const lean = useRef<Lean>(null);

  useLayoutEffect(() => {
    const drawing = svg.current!;
    const root = drawing.parentElement!;
    const draw = () => drawBorder(root, drawing, id);
    draw();
    const resize = new ResizeObserver(draw);
    resize.observe(root, { box: "border-box" });
    // A new class or screen width can change the corners but not the size.
    window.addEventListener("resize", draw);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, [id, className]);

  useEffect(() => {
    const instance = createLean(svg.current!.parentElement!);
    lean.current = instance;
    return () => instance.destroy();
  }, []);

  useEffect(() => lean.current?.setPull(pull), [pull]);

  return (
    <div
      data-card=""
      className={join(
        "relative flex flex-col gap-4 rounded-xl border border-(--card-ink) bg-white p-6 text-zinc-900",
        // The plain border shows until the script draws the pen line, and in
        // high contrast mode, where a transparent border gets the system color.
        "data-drawn:border-transparent",
        className,
      )}
      style={{ "--card-ink": color, ...style } as CSSProperties}
      {...props}
    >
      {typeof children === "string" ? (
        <div>{toSentences(children)}</div>
      ) : (
        children
      )}
      <svg
        ref={svg}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
      >
        <path
          fill="none"
          stroke="var(--card-ink)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={join("flex flex-col gap-1", className)} {...props} />;
}

export function CardTitle({
  className,
  children,
  ...props
}: ComponentProps<"h3">) {
  return (
    <h3
      className={join("text-lg leading-snug font-semibold", className)}
      {...props}
    >
      {toSentences(children)}
    </h3>
  );
}

export function CardDescription({
  className,
  children,
  ...props
}: ComponentProps<"p">) {
  return (
    <p
      className={join("text-sm text-zinc-600", className)}
      {...props}
    >
      {toSentences(children)}
    </p>
  );
}

export function CardContent({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div className={join("text-sm leading-6", className)} {...props}>
      {toSentences(children)}
    </div>
  );
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={join("flex items-center gap-3", className)} {...props} />
  );
}

/** Text styles that stay inside their sentence. */
const inline = new Set<unknown>(
  "a abbr b br cite code del em i ins kbd mark q s small span strong sub sup time u wbr".split(" "),
);
/** Elements that have sentences of their own. */
const blocks = new Set<unknown>([
  Fragment,
  ..."blockquote div li ol p ul".split(" "),
]);

/** Wraps each sentence in a span, so that it can move without the others. */
function toSentences(children: ReactNode): ReactNode {
  const result: ReactNode[] = [];
  let sentence: ReactNode[] = [];

  function end() {
    if (!sentence.length) return;
    result.push(
      <span key={result.length} data-sentence="" className="relative">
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

/**
 * Draws the border as one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The seed gives each card its own drawing.
 */
function drawBorder(root: HTMLElement, svg: SVGSVGElement, seed: string) {
  const { offsetWidth: width, offsetHeight: height } = root;
  if (!width || !height) return;
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;

  const radius = Math.min(
    parseFloat(getComputedStyle(root).borderTopLeftRadius) || 0,
    width / 2,
    height / 2,
  );
  // The centers of the corners, clockwise from the top right.
  const corners = [
    [width - radius, radius],
    [width - radius, height - radius],
    [radius, height - radius],
    [radius, radius],
  ];
  // Points along the edge, each with the direction that faces out.
  const edge: { x: number; y: number; angle: number }[] = [];
  corners.forEach(([x, y], index) => {
    const angle = ((index - 1) * Math.PI) / 2;
    const [fromX, fromY] = corners[(index + 3) % 4];
    const side = Math.max(1, Math.round(Math.hypot(x - fromX, y - fromY) / 5));
    for (let step = 0; step < side; step++) {
      edge.push({
        x: fromX + ((x - fromX) * step) / side + radius * Math.cos(angle),
        y: fromY + ((y - fromY) * step) / side + radius * Math.sin(angle),
        angle,
      });
    }
    const bend = Math.max(1, Math.round((radius * Math.PI) / 2 / 3));
    for (let step = 0; step < bend; step++) {
      const turned = angle + ((step / bend) * Math.PI) / 2;
      edge.push({
        x: x + radius * Math.cos(turned),
        y: y + radius * Math.sin(turned),
        angle: turned,
      });
    }
  });

  // Start on the top edge, go around, and pass the start by a few points.
  const start = 3 + (hash % 5);
  const count = edge.length + 7;
  let length = 0;
  const points = Array.from({ length: count }, (_, index) => {
    const { x, y, angle } = edge[(start + index) % edge.length];
    const before = edge[(start + index - 1) % edge.length];
    length += Math.hypot(x - before.x, y - before.y);
    const out =
      1.1 * Math.sin(length / 41 + hash) +
      0.6 * Math.sin(length / 17 + hash * 2) +
      4 * (index / count - 0.5);
    return `${(x + out * Math.cos(angle)).toFixed(1)} ${(y + out * Math.sin(angle)).toFixed(1)}`;
  });
  svg.firstElementChild!.setAttribute("d", `M${points.join("L")}`);
  root.dataset.drawn = "";
}

type Lean = ReturnType<typeof createLean>;

const STEP = 1 / 240;
/** How far from the text the cursor still pulls it, in pixels. */
const REACH = 110;

function limit(value: number) {
  return Math.min(Math.max(value, -1), 1);
}

/**
 * Leans the sentences toward the cursor on soft springs, the nearest one most.
 * They swing back when the cursor leaves the card.
 */
function createLean(root: HTMLElement) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const springs = new WeakMap<Element, ReturnType<typeof createSpring>>();
  let cursor: { x: number; y: number } | null = null;
  let pull = 0;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function createSpring() {
    return { x: 0, y: 0, vx: 0, vy: 0, toX: 0, toY: 0 };
  }

  /** The sentences of each block of text, without those of a card inside this one. */
  function findBlocks() {
    const found = new Map<Element, ReturnType<typeof measure>[]>();
    for (const node of root.querySelectorAll<HTMLElement>("[data-sentence]")) {
      if (node.closest("[data-card]") !== root) continue;
      const block = node.parentElement!;
      found.set(block, [...(found.get(block) ?? []), measure(node)]);
    }
    return [...found.values()];
  }

  /** Where the lines of a sentence are when it does not lean. */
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

  function aim(sentences: ReturnType<typeof measure>[]) {
    const lines = sentences.flatMap(({ lines }) => lines);
    if (!cursor || !lines.length || reducedMotion.matches) {
      for (const { spring } of sentences) spring.toX = spring.toY = 0;
      return;
    }
    const { x, y } = cursor;
    const nearness = (rects: typeof lines) =>
      Math.max(
        0,
        ...rects.map(
          ({ left, right, top, bottom }) =>
            1 -
            Math.hypot(
              Math.max(left - x, 0, x - right),
              Math.max(top - y, 0, y - bottom),
            ) /
              REACH,
        ),
      );
    const left = Math.min(...lines.map((line) => line.left));
    const right = Math.max(...lines.map((line) => line.right));
    const top = Math.min(...lines.map((line) => line.top));
    const bottom = Math.max(...lines.map((line) => line.bottom));
    // One direction for the block, so that its sentences do not collide.
    const towardX = limit((2 * x - left - right) / (right - left));
    const towardY = limit((2 * y - top - bottom) / (bottom - top + 16));
    const near = nearness(lines);
    for (const { spring, lines } of sentences) {
      // Farther sentences lean less, by no more than the space between two.
      const less = Math.min(0.3 * pull, 3.6) * (1 - nearness(lines));
      const amount = near * (pull - less);
      spring.toX = amount * towardX;
      // Less up and down, so that the lines stay easy to read.
      spring.toY = amount * towardY * 0.4;
    }
  }

  function tick(now: number) {
    frame = 0;
    const blocks = findBlocks();
    blocks.forEach(aim);
    pending += last ? Math.min((now - last) / 1000, 1 / 20) : STEP;
    last = now;
    const steps = Math.floor(pending / STEP);
    pending -= steps * STEP;

    let moving = false;
    for (const { node, spring } of blocks.flat()) {
      for (let step = 0; step < steps; step++) {
        spring.vx += (260 * (spring.toX - spring.x) - 11 * spring.vx) * STEP;
        spring.vy += (260 * (spring.toY - spring.y) - 11 * spring.vy) * STEP;
        spring.x += spring.vx * STEP;
        spring.y += spring.vy * STEP;
      }
      const resting =
        Math.hypot(spring.toX - spring.x, spring.toY - spring.y) < 0.05 &&
        Math.hypot(spring.vx, spring.vy) < 1;
      if (resting || reducedMotion.matches) {
        spring.x = spring.toX;
        spring.y = spring.toY;
        spring.vx = spring.vy = 0;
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
    // Hold still for touch, and while someone selects text.
    if (event.pointerType === "touch" || event.buttons) return;
    cursor = { x: event.clientX, y: event.clientY };
    update();
  }

  function release() {
    cursor = null;
    update();
  }

  root.addEventListener("pointermove", follow);
  root.addEventListener("pointerleave", release);

  return {
    setPull(next: number) {
      pull = next;
      if (cursor) update();
    },
    destroy() {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", follow);
      root.removeEventListener("pointerleave", release);
    },
  };
}
