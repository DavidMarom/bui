"use client";

import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";

function join(...classes: (string | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export type SketchTextAreaProps = Omit<ComponentProps<"div">, "color"> & {
  /** Shows the hand-drawn border. */
  border?: boolean;
  /** Any CSS color for the hand-drawn border. */
  color?: string;
  /** How far a passing cursor pushes the content, in pixels. 0 keeps it still. */
  push?: number;
  /** How far a passing cursor bends the border, in pixels. 0 keeps it still. */
  wobble?: number;
};

export function SketchTextArea({
  border = true,
  color = "oklch(0.552 0.016 285.938)",
  push = 16,
  wobble = 18,
  className,
  style,
  children,
  ref,
  ...props
}: SketchTextAreaProps) {
  const id = useId();
  const area = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pen = useRef<Border>(null);
  const shove = useRef<Shove>(null);

  useImperativeHandle(ref, () => area.current!);

  useLayoutEffect(() => {
    if (!border) return;
    const instance = createBorder(area.current!, svg.current!, id);
    pen.current = instance;
    return () => instance.destroy();
  }, [id, border, className]);

  useLayoutEffect(
    () => pen.current?.setWobble(wobble),
    [wobble, id, border, className],
  );

  useEffect(() => {
    const instance = createShove(area.current!);
    shove.current = instance;
    return () => instance.destroy();
  }, []);

  useEffect(() => shove.current?.setPush(push), [push]);

  return (
    <div
      ref={area}
      data-sketch-text-area=""
      className={join(
        "relative space-y-4 rounded-xl p-6 leading-7 text-zinc-900",
        // The plain border shows until the script draws the pen line, and in
        // high contrast mode, where a transparent border gets the system color.
        border ? "border border-(--sketch-ink) data-drawn:border-transparent" : undefined,
        className,
      )}
      style={{ "--sketch-ink": color, ...style } as CSSProperties}
      {...props}
    >
      {border && (
        <svg
          ref={svg}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible forced-colors:hidden"
        >
          <path
            fill="none"
            stroke="var(--sketch-ink)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {toPieces(children)}
    </div>
  );
}

/** Text styles that stay inside their sentence. */
const inline = new Set<unknown>(
  "a abbr b br cite code del em i ins kbd mark q s small span strong sub sup time u wbr".split(" "),
);
/** Elements whose content moves piece by piece. */
const blocks = new Set<unknown>([
  Fragment,
  ..."article aside blockquote div footer h1 h2 h3 h4 h5 h6 header p section".split(" "),
]);
const lists = new Set<unknown>(["ul", "ol"]);

type Parent = { className?: string; children?: ReactNode };

/**
 * Splits the content into pieces that can each move: every sentence, every list
 * item, and every other element or component as a whole.
 */
function toPieces(children: ReactNode): ReactNode {
  const result: ReactNode[] = [];
  let sentence: ReactNode[] = [];

  function end() {
    if (!sentence.length) return;
    result.push(
      <span key={result.length} data-piece="" className="relative">
        {sentence}
      </span>,
    );
    sentence = [];
  }

  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      for (const part of `${child}`.split(/(?<=[.!?…]["'”’)\]]*\s+)/)) {
        sentence.push(part);
        if (/[.!?…]["'”’)\]]*\s+$/.test(part)) end();
      }
      continue;
    }
    if (isValidElement(child) && inline.has(child.type)) {
      sentence.push(child);
      continue;
    }
    end();
    if (isValidElement<Parent>(child) && child.props.children != null) {
      const inner = child.props.children;
      if (blocks.has(child.type)) {
        result.push(cloneElement(child, undefined, toPieces(inner)));
        continue;
      }
      const items = Children.toArray(inner);
      if (lists.has(child.type) && items.every(isItem)) {
        result.push(cloneElement(child, undefined, items.map(toMovingItem)));
        continue;
      }
    }
    result.push(
      <span key={`piece-${result.length}`} data-piece="wrapper" className="relative">
        {child}
      </span>,
    );
  }
  end();
  return result;
}

function isItem(child: ReactNode) {
  return isValidElement(child) && child.type === "li";
}

/** A list item moves as a whole, so that its marker comes along. */
function toMovingItem(child: ReactNode) {
  if (!isValidElement<Parent>(child)) return child;
  return cloneElement(child, {
    "data-piece": "",
    className: join("relative", child.props.className),
  } as Parent);
}

type Border = ReturnType<typeof createBorder>;

/** How far from the border the cursor still bends it, in pixels. */
const BORDER_REACH = 44;

/**
 * Draws the border as one stroke of a pen: a little uneven, with ends that
 * overlap but do not meet. The seed gives each area its own drawing. The line
 * is a loop of jelly: a cursor that passes it bends it along, and the bend
 * runs around the corners in waves until it settles.
 */
function createBorder(root: HTMLElement, svg: SVGSVGElement, seed: string) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let hash = 7;
  for (const letter of seed) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
  // The pen starts on the top edge, and passes its start by a few points.
  const start = 3 + (hash % 5);

  /** Points along the edge, each with the direction that faces out. */
  let edge: { x: number; y: number; angle: number }[] = [];
  /** How far the pen strays from the edge at each point of its stroke. */
  let stray: number[] = [];
  /** How far each point of the edge is bent outwards, its speed, and its goal. */
  let bend = new Float32Array();
  let velocity = new Float32Array();
  let goal = new Float32Array();
  let cursor: (Point & { time: number }) | null = null;
  let wobble = 0;
  let frame = 0;
  let last = 0;
  let pending = 0;

  function measure() {
    const { offsetWidth: width, offsetHeight: height } = root;
    if (!width || !height) return;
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
    edge = [];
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
      const turn = Math.max(1, Math.round((radius * Math.PI) / 2 / 3));
      for (let step = 0; step < turn; step++) {
        const turned = angle + ((step / turn) * Math.PI) / 2;
        edge.push({
          x: x + radius * Math.cos(turned),
          y: y + radius * Math.sin(turned),
          angle: turned,
        });
      }
    });

    const count = edge.length + 7;
    let length = 0;
    stray = Array.from({ length: count }, (_, index) => {
      const { x, y } = edge[(start + index) % edge.length];
      const before = edge[(start + index - 1) % edge.length];
      length += Math.hypot(x - before.x, y - before.y);
      return (
        1.1 * Math.sin(length / 41 + hash) +
        0.6 * Math.sin(length / 17 + hash * 2) +
        4 * (index / count - 0.5)
      );
    });
    if (bend.length !== edge.length) {
      bend = new Float32Array(edge.length);
      velocity = new Float32Array(edge.length);
      goal = new Float32Array(edge.length);
    }
    draw();
    root.dataset.drawn = "";
  }

  function draw() {
    const points = stray.map((distance, index) => {
      const at = (start + index) % edge.length;
      const { x, y, angle } = edge[at];
      const out = distance + bend[at];
      return `${(x + out * Math.cos(angle)).toFixed(1)} ${(y + out * Math.sin(angle)).toFixed(1)}`;
    });
    svg.firstElementChild!.setAttribute("d", `M${points.join("L")}`);
  }

  function tick(now: number) {
    frame = 0;
    const elapsed = last ? Math.min((now - last) / 1000, 1 / 20) : STEP;
    last = now;
    pending += elapsed;
    const steps = Math.floor(pending / STEP);
    pending -= steps * STEP;

    const count = bend.length;
    for (let step = 0; step < steps; step++) {
      for (let index = 0; index < count; index++) {
        // Each point pulls on the two next to it, which carries the wave along.
        const pull =
          bend[(index + 1) % count] + bend[(index + count - 1) % count] - 2 * bend[index];
        velocity[index] +=
          (9000 * pull + 320 * (goal[index] - bend[index]) - 3.5 * velocity[index]) * STEP;
      }
      for (let index = 0; index < count; index++) bend[index] += velocity[index] * STEP;
    }
    const fade = Math.exp(-elapsed / 0.1);
    let moving = false;
    for (let index = 0; index < count; index++) {
      goal[index] *= fade;
      moving ||=
        Math.abs(goal[index]) > 0.05 ||
        Math.abs(bend[index]) > 0.05 ||
        Math.abs(velocity[index]) > 1;
    }
    if (moving && !reducedMotion.matches) {
      frame = requestAnimationFrame(tick);
    } else {
      bend.fill(0);
      velocity.fill(0);
      goal.fill(0);
      last = 0;
    }
    draw();
  }

  function follow(event: PointerEvent) {
    // Hold still for touch, and while someone selects text.
    if (event.pointerType === "touch" || event.buttons) {
      cursor = null;
      return;
    }
    const from = cursor;
    cursor = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!from || !wobble || reducedMotion.matches) return;
    const box = root.getBoundingClientRect();
    if (
      Math.max(from.x, cursor.x) < box.left - BORDER_REACH ||
      Math.min(from.x, cursor.x) > box.right + BORDER_REACH ||
      Math.max(from.y, cursor.y) < box.top - BORDER_REACH ||
      Math.min(from.y, cursor.y) > box.bottom + BORDER_REACH
    ) {
      return;
    }
    const dx = cursor.x - from.x;
    const dy = cursor.y - from.y;
    const seconds = Math.max(cursor.time - from.time, 4) / 1000;
    // A faster cursor bends the line further, up to the limit.
    const force = wobble / (Math.hypot(dx, dy) + 250 * seconds);
    edge.forEach(({ x, y, angle }, index) => {
      // The distance from this point to the way the cursor went.
      const toX = box.left + x - from.x;
      const toY = box.top + y - from.y;
      const along = (toX * dx + toY * dy) / (dx * dx + dy * dy || 1);
      const part = Math.min(1, Math.max(0, along));
      const distance = Math.hypot(toX - part * dx, toY - part * dy);
      if (distance >= BORDER_REACH) return;
      const near = (1 - (distance / BORDER_REACH) ** 2) ** 2;
      const out = force * (dx * Math.cos(angle) + dy * Math.sin(angle));
      goal[index] += (out - goal[index]) * near;
    });
    frame ||= requestAnimationFrame(tick);
  }

  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(root, { box: "border-box" });
  // A new class or screen width can change the corners but not the size.
  window.addEventListener("resize", measure);
  // On the window, because the cursor often comes from outside the border.
  window.addEventListener("pointermove", follow);

  return {
    setWobble(next: number) {
      wobble = next;
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", follow);
      delete root.dataset.drawn;
    },
  };
}

type Shove = ReturnType<typeof createShove>;

const STEP = 1 / 240;
/** How far from a piece the cursor still pushes it, in pixels. */
const REACH = 36;

type Point = { x: number; y: number };

/**
 * Pushes the pieces along the way the cursor moves, as if it brushes past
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

  /** The pieces that stand next to each other, without those of an area inside this one. */
  function findGroups() {
    const groups: ReturnType<typeof measure>[][] = [];
    let previous: Element | null = null;
    for (const node of root.querySelectorAll<HTMLElement>("[data-piece]")) {
      if (node.parentElement!.closest("[data-sketch-text-area]") !== root) continue;
      if (previous && node.previousElementSibling === previous) {
        groups.at(-1)!.push(measure(node));
      } else {
        groups.push([measure(node)]);
      }
      previous = node;
    }
    return groups;
  }

  /** Where the boxes of a piece are when nothing pushes it: one for each line of text. */
  function measure(node: HTMLElement) {
    const spring = springs.get(node) ?? createSpring();
    springs.set(node, spring);
    // A wrapper is only as tall as a line of text, so look at what is inside it.
    const boxes = node.dataset.piece === "wrapper" ? [...node.children] : [node];
    const lines = boxes
      .flatMap((box) => [...box.getClientRects()])
      .map((line) => ({
        left: line.left - spring.x,
        right: line.right - spring.x,
        top: line.top - spring.y,
        bottom: line.bottom - spring.y,
      }));
    return { node, spring, lines };
  }

  /** 1 when the cursor passed over these boxes, down to 0 at the end of its reach. */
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

  function shove(pieces: ReturnType<typeof measure>[]) {
    const near = nearness(pieces.flatMap(({ lines }) => lines));
    if (!near) return;
    // A faster cursor pushes harder, up to the limit.
    const force = push / (Math.hypot(speed.x, speed.y) + 250);
    for (const { spring, lines } of pieces) {
      // The whole group moves, so that its pieces do not collide. The others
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
